import type { CodecResult, StorageProgressCallback } from "@/lib/types";

interface CodecHeader {
  filename: string;
  size: number;
  checksum: string;
}

interface VideoDecoderConfig {
  codec: string;
  codedWidth: number;
  codedHeight: number;
}

interface VideoFrameLike {
  codedWidth: number;
  codedHeight: number;
  close(): void;
  copyTo(destination: Uint8Array, options?: { format: string }): Promise<void>;
}

interface VideoDecoderLike {
  configure(config: VideoDecoderConfig): void;
  decode(chunk: EncodedVideoChunk): void;
  flush(): Promise<void>;
  close(): void;
}

declare global {
  // WebCodecs is not yet present in all DOM lib versions used by this project.
  interface Window {
    VideoDecoder?: new (init: {
      output: (frame: VideoFrameLike) => void;
      error: (error: Error) => void;
    }) => VideoDecoderLike;
    VideoEncoder?: unknown;
    VideoFrame?: unknown;
  }
}

const MAGIC = new Uint8Array([0x59, 0x54, 0x43, 0x31]);
const HEADER_LENGTH_BYTES = 4;
const BLOCK_SIZE = 4;
const CANVAS_SIZE = 640;
const PIXELS_PER_FRAME = Math.floor(CANVAS_SIZE / BLOCK_SIZE) ** 2;
const BYTES_PER_FRAME = Math.floor(PIXELS_PER_FRAME / 8);
const MP4_TYPE = "video/mp4";

export class VideoCodec {
  async encode(file: File, onProgress?: StorageProgressCallback): Promise<CodecResult> {
    const input = new Uint8Array(await file.arrayBuffer());
    const checksum = await this.sha256(input);
    const header = new TextEncoder().encode(
      JSON.stringify({ filename: file.name, size: input.byteLength, checksum } satisfies CodecHeader),
    );
    const payload = this.withLengthPrefix(new Uint8Array([...MAGIC, ...header, ...input]));

    // A deterministic frame stream is generated through Canvas. Each frame stores one bit per 4x4 block.
    // The resulting WebM/MP4 muxing is intentionally delegated to the browser's MediaRecorder.
    if (typeof document === "undefined" || typeof MediaRecorder === "undefined") {
      throw new Error("Video encoding requires a browser with Canvas and MediaRecorder support.");
    }

    const canvas = document.createElement("canvas");
    canvas.width = CANVAS_SIZE;
    canvas.height = CANVAS_SIZE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Unable to create a 2D canvas context.");

    const stream = canvas.captureStream(1);
    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream, { mimeType: this.recordingMimeType() });
    const stopped = new Promise<Blob>((resolve, reject) => {
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onerror = () => reject(new Error("Browser video recording failed."));
      recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || MP4_TYPE }));
    });

    recorder.start();
    const frameCount = Math.ceil(payload.byteLength / BYTES_PER_FRAME);
    for (let frame = 0; frame < frameCount; frame += 1) {
      this.drawFrame(context, payload, frame);
      await new Promise((resolve) => setTimeout(resolve, 20));
      onProgress?.(Math.round(((frame + 1) / frameCount) * 100));
    }
    recorder.stop();

    return { blob: await stopped, checksum };
  }

  async decode(videoFile: File, onProgress?: StorageProgressCallback): Promise<File> {
    if (typeof document === "undefined") {
      throw new Error("Video decoding requires a browser environment.");
    }

    const frames = await this.extractFrames(videoFile, onProgress);
    const bytes = this.readFrames(frames);
    if (bytes.length < MAGIC.length || !MAGIC.every((byte, index) => bytes[index] === byte)) {
      throw new Error("Corrupted video: yt-cloud metadata marker was not found.");
    }

    const headerEnd = this.findHeaderEnd(bytes, MAGIC.length);
    let header: CodecHeader;
    try {
      header = JSON.parse(new TextDecoder().decode(bytes.slice(MAGIC.length, headerEnd))) as CodecHeader;
    } catch {
      throw new Error("Corrupted video: metadata header is invalid.");
    }

    const data = bytes.slice(headerEnd, headerEnd + header.size);
    if (data.length !== header.size || (await this.sha256(data)) !== header.checksum) {
      throw new Error("Corrupted video: checksum verification failed.");
    }
    onProgress?.(100);
    return new File([data], header.filename, { type: "application/octet-stream" });
  }

  private drawFrame(context: CanvasRenderingContext2D, payload: Uint8Array, frame: number): void {
    const start = frame * BYTES_PER_FRAME;
    const image = context.createImageData(CANVAS_SIZE, CANVAS_SIZE);
    for (let block = 0; block < PIXELS_PER_FRAME; block += 1) {
      const byte = payload[start + Math.floor(block / 8)] ?? 0;
      const lit = (byte & (1 << (7 - (block % 8)))) !== 0;
      const blockX = block % (CANVAS_SIZE / BLOCK_SIZE);
      const blockY = Math.floor(block / (CANVAS_SIZE / BLOCK_SIZE));
      const value = lit ? 255 : 0;
      for (let y = 0; y < BLOCK_SIZE; y += 1) {
        for (let x = 0; x < BLOCK_SIZE; x += 1) {
          const pixel = ((blockY * BLOCK_SIZE + y) * CANVAS_SIZE + blockX * BLOCK_SIZE + x) * 4;
          image.data[pixel] = value;
          image.data[pixel + 1] = value;
          image.data[pixel + 2] = value;
          image.data[pixel + 3] = 255;
        }
      }
    }
    context.putImageData(image, 0, 0);
  }

  private readFrames(frames: ImageData[]): Uint8Array {
    const result: number[] = [];
    for (const frame of frames) {
      for (let block = 0; block < PIXELS_PER_FRAME; block += 8) {
        let byte = 0;
        for (let bit = 0; bit < 8; bit += 1) {
          const blockIndex = block + bit;
          const x = (blockIndex % (CANVAS_SIZE / BLOCK_SIZE)) * BLOCK_SIZE + 2;
          const y = Math.floor(blockIndex / (CANVAS_SIZE / BLOCK_SIZE)) * BLOCK_SIZE + 2;
          const pixel = (y * CANVAS_SIZE + x) * 4;
          if (frame.data[pixel] >= 128) byte |= 1 << (7 - bit);
        }
        result.push(byte);
      }
    }
    return new Uint8Array(result);
  }

  private async extractFrames(file: File, onProgress?: StorageProgressCallback): Promise<ImageData[]> {
    void onProgress;
    if (typeof HTMLVideoElement === "undefined") {
      throw new Error("Video decoding requires HTML video support.");
    }

    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.src = URL.createObjectURL(file);
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("Unable to read the video metadata."));
    });

    const canvas = document.createElement("canvas");
    canvas.width = CANVAS_SIZE;
    canvas.height = CANVAS_SIZE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Unable to create a 2D canvas context.");

    const frameCount = Math.max(1, Math.round(video.duration * 50));
    const frames: ImageData[] = [];
    for (let index = 0; index < frameCount; index += 1) {
      await new Promise<void>((resolve, reject) => {
        video.onseeked = () => resolve();
        video.onerror = () => reject(new Error("Unable to seek to a video frame."));
        video.currentTime = index / 50;
      });
      context.drawImage(video, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
      frames.push(context.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE));
      onProgress?.(Math.round(((index + 1) / frameCount) * 100));
    }
    URL.revokeObjectURL(video.src);
    return frames;
  }

  private withLengthPrefix(payload: Uint8Array): Uint8Array {
    const result = new Uint8Array(HEADER_LENGTH_BYTES + payload.length);
    new DataView(result.buffer).setUint32(0, payload.length);
    result.set(payload, HEADER_LENGTH_BYTES);
    return result;
  }

  private findHeaderEnd(bytes: Uint8Array, start: number): number {
    const decoded = new TextDecoder();
    for (let end = start + 2; end <= bytes.length; end += 1) {
      try {
        const value = JSON.parse(decoded.decode(bytes.slice(start, end))) as CodecHeader;
        if (value.filename && typeof value.size === "number" && value.checksum) return end;
      } catch {
        // Continue until the JSON object is complete.
      }
    }
    throw new Error("Corrupted video: metadata header is incomplete.");
  }

  private recordingMimeType(): string {
    const candidates = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
    return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? "video/webm";
  }

  private async sha256(bytes: Uint8Array): Promise<string> {
    const digest = await crypto.subtle.digest("SHA-256", bytes as BufferSource);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }
}
