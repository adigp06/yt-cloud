import type { CodecResult, StorageProgressCallback } from "@/lib/types";

interface CodecHeader {
  filename: string;
  size: number;
  checksum: string;
}

export interface DecodeProgress {
  currentFrame: number;
  totalFrames: number;
  etaSeconds: number;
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
const BLOCK_SIZE = 8;
const VIDEO_WIDTH = 1280;
const VIDEO_HEIGHT = 720;
const GRID_COLS = VIDEO_WIDTH / BLOCK_SIZE;
const GRID_ROWS = VIDEO_HEIGHT / BLOCK_SIZE;
const FRAME_RATE = 30;
const MIN_DURATION_SECONDS = 3;
const PIXELS_PER_FRAME = GRID_COLS * GRID_ROWS;
const BYTES_PER_FRAME = Math.floor(PIXELS_PER_FRAME / 8);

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
    canvas.width = VIDEO_WIDTH;
    canvas.height = VIDEO_HEIGHT;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Unable to create a 2D canvas context.");

    const stream = canvas.captureStream(FRAME_RATE);
    const chunks: Blob[] = [];
    const recordingMimeType = this.recordingMimeType();
    const recorder = new MediaRecorder(stream, { mimeType: recordingMimeType });
    const stopped = new Promise<Blob>((resolve, reject) => {
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onerror = () => reject(new Error("Browser video recording failed."));
      recorder.onstop = () => resolve(new Blob(chunks, { type: recordingMimeType }));
    });

    recorder.start();
    const payloadFrameCount = Math.ceil(payload.byteLength / BYTES_PER_FRAME);
    const frameCount = Math.max(payloadFrameCount, FRAME_RATE * MIN_DURATION_SECONDS);
    for (let frame = 0; frame < frameCount; frame += 1) {
      this.drawFrame(context, payload, frame % payloadFrameCount);
      await new Promise((resolve) => setTimeout(resolve, 1000 / FRAME_RATE));
      onProgress?.(Math.round(((frame + 1) / frameCount) * 100));
    }
    recorder.stop();

    return { blob: await stopped, checksum };
  }

  async decode(videoFile: File, onProgress?: (progress: DecodeProgress) => void): Promise<File> {
    if (typeof document === "undefined") {
      throw new Error("Video decoding requires a browser environment.");
    }

    const frames = await this.extractFrames(videoFile, onProgress);
    const candidateBlockSizes = [8, 4, 16];
    const frameZeroAttempts = candidateBlockSizes.map((blockSize) => ({
      blockSize,
      bytes: this.stripPrefix(this.readFrame(frames[0], blockSize)),
    }));
    const matchingFrameZero = frameZeroAttempts.find(({ bytes }) => this.hasMagic(bytes));
    const bytes = matchingFrameZero?.bytes ?? this.findPayload(frames, candidateBlockSizes);
    if (!bytes) throw new Error("Corrupted video: yt-cloud metadata marker was not found.");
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
    onProgress?.({ currentFrame: frames.length, totalFrames: frames.length, etaSeconds: 0 });
    return new File([data], header.filename, { type: "application/octet-stream" });
  }

  private drawFrame(context: CanvasRenderingContext2D, payload: Uint8Array, frame: number): void {
    const start = frame * BYTES_PER_FRAME;
    const image = context.createImageData(VIDEO_WIDTH, VIDEO_HEIGHT);
    for (let block = 0; block < PIXELS_PER_FRAME; block += 1) {
      const byte = payload[start + Math.floor(block / 8)] ?? 0;
      const lit = (byte & (1 << (7 - (block % 8)))) !== 0;
      const blocksPerRow = VIDEO_WIDTH / BLOCK_SIZE;
      const blockX = block % blocksPerRow;
      const blockY = Math.floor(block / blocksPerRow);
      const value = lit ? 255 : 0;
      for (let y = 0; y < BLOCK_SIZE; y += 1) {
        for (let x = 0; x < BLOCK_SIZE; x += 1) {
          const pixel = ((blockY * BLOCK_SIZE + y) * VIDEO_WIDTH + blockX * BLOCK_SIZE + x) * 4;
          image.data[pixel] = value;
          image.data[pixel + 1] = value;
          image.data[pixel + 2] = value;
          image.data[pixel + 3] = 255;
        }
      }
    }
    context.putImageData(image, 0, 0);
  }

  private findPayload(frames: ImageData[], blockSizes: number[]): Uint8Array | null {
    for (const frame of frames) {
      for (const blockSize of blockSizes) {
        const bytes = this.stripPrefix(this.readFrame(frame, blockSize));
        if (this.hasMagic(bytes)) return bytes;
      }
    }
    return null;
  }

  private stripPrefix(bytes: Uint8Array): Uint8Array {
    const markerOffset = this.findMagicOffset(bytes);
    return markerOffset > 0 ? bytes.slice(markerOffset) : bytes;
  }

  private findMagicOffset(bytes: Uint8Array): number {
    for (let offset = 0; offset <= Math.min(16, bytes.length - MAGIC.length); offset += 1) {
      if (MAGIC.every((byte, index) => bytes[offset + index] === byte)) return offset;
    }
    return -1;
  }

  private hasMagic(bytes: Uint8Array): boolean {
    return this.findMagicOffset(bytes) === 0;
  }

  private readFrame(frame: ImageData, blockSize: number): Uint8Array {
    const gridCols = VIDEO_WIDTH / blockSize;
    const gridRows = VIDEO_HEIGHT / blockSize;
    const pixelsPerFrame = gridCols * gridRows;
    const blockWidth = frame.width / gridCols;
    const blockHeight = frame.height / gridRows;
    const result: number[] = [];
    let minLuminance = 255;
    let maxLuminance = 0;
    for (let block = 0; block < pixelsPerFrame; block += 8) {
      let byte = 0;
      for (let bit = 0; bit < 8; bit += 1) {
        const blockIndex = block + bit;
        const blockX = (blockIndex % gridCols) * blockWidth;
        const blockY = Math.floor(blockIndex / gridCols) * blockHeight;
        let luminance = 0;
        let samples = 0;
        for (let y = Math.max(1, Math.floor(blockHeight * 0.25)); y < Math.min(blockHeight - 1, Math.ceil(blockHeight * 0.75)); y += 1) {
          for (let x = Math.max(1, Math.floor(blockWidth * 0.25)); x < Math.min(blockWidth - 1, Math.ceil(blockWidth * 0.75)); x += 1) {
            const pixel = (Math.floor(blockY + y) * frame.width + Math.floor(blockX + x)) * 4;
            const value = 0.2126 * frame.data[pixel] + 0.7152 * frame.data[pixel + 1] + 0.0722 * frame.data[pixel + 2];
            luminance += value;
            minLuminance = Math.min(minLuminance, value);
            maxLuminance = Math.max(maxLuminance, value);
            samples += 1;
          }
        }
        if (samples > 0 && luminance / samples > 127) byte |= 1 << (7 - bit);
      }
      result.push(byte);
    }
    void minLuminance;
    void maxLuminance;
    return new Uint8Array(result);
  }

  private toHex(bytes: Uint8Array): string {
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(" ");
  }

  private toAscii(bytes: Uint8Array): string {
    return String.fromCharCode(...bytes.map((byte) => (byte >= 32 && byte < 127 ? byte : 46)));
  }

  private async extractFrames(file: File, onProgress?: (progress: DecodeProgress) => void): Promise<ImageData[]> {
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
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Unable to create a 2D canvas context.");

    const frameCount = Math.max(1, Math.round(video.duration * FRAME_RATE));
    console.log("yt-cloud video dimensions", { width: video.videoWidth, height: video.videoHeight, durationSeconds: video.duration, totalFrames: frameCount });
    console.log("yt-cloud expected grid", { encodedWidth: VIDEO_WIDTH, encodedHeight: VIDEO_HEIGHT, gridCols: GRID_COLS, gridRows: GRID_ROWS, encodedBlockSize: BLOCK_SIZE });
    const frames: ImageData[] = [];
    const startedAt = performance.now();
    for (let index = 0; index < frameCount; index += 1) {
      await new Promise<void>((resolve, reject) => {
        video.onseeked = () => resolve();
        video.onerror = () => reject(new Error("Unable to seek to a video frame."));
        video.currentTime = index / FRAME_RATE;
      });
      context.drawImage(video, 0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
      frames.push(context.getImageData(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT));
      const completed = index + 1;
      const elapsed = (performance.now() - startedAt) / 1000;
      onProgress?.({ currentFrame: completed, totalFrames: frameCount, etaSeconds: completed > 0 ? Math.max(0, Math.ceil((elapsed / completed) * (frameCount - completed))) : 0 });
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
