import { StorageProvider } from "@/lib/storage/StorageProvider";
import type { StorageProgressCallback } from "@/lib/types";

const YOUTUBE_UPLOAD_URL = "https://www.googleapis.com/upload/youtube/v3/videos";
const YOUTUBE_API_URL = "https://www.googleapis.com/youtube/v3/videos";

export class QuotaExceededError extends Error {
  readonly name = "QuotaExceededError";
  readonly quotaUnits = 1_600;

  constructor(message = "YouTube API daily quota has been exceeded.") {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

interface YouTubeVideoResponse {
  id?: string;
}

interface YouTubeErrorResponse {
  error?: {
    errors?: Array<{ reason?: string }>;
    message?: string;
  };
}

export class YouTubeProvider extends StorageProvider {
  constructor(private readonly accessToken: string) {
    super();
    if (!accessToken.trim()) {
      throw new Error("A Google OAuth access token is required.");
    }
  }

  async upload(
    blob: Blob,
    title: string,
    onProgress?: StorageProgressCallback,
  ): Promise<string> {
    const videoType = blob.type.split(";", 1)[0].toLowerCase();
    if (videoType !== "video/mp4" && videoType !== "video/webm") {
      throw new TypeError("YouTubeProvider only accepts MP4 or WebM video blobs.");
    }

    const metadata = {
      snippet: {
        title,
        description: "Uploaded by yt-cloud",
      },
      status: {
        privacyStatus: "unlisted",
        selfDeclaredMadeForKids: false,
      },
    };

    const separator = "yt-cloud-metadata";
    const body = new Blob([
      `--${separator}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,
      JSON.stringify(metadata),
      `\r\n--${separator}\r\nContent-Type: ${videoType}\r\n\r\n`,
      blob.slice(0, blob.size, videoType),
      `\r\n--${separator}--`,
    ]);

    const response = await fetch(
      `${YOUTUBE_UPLOAD_URL}?part=snippet,status&uploadType=multipart`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          "Content-Type": `multipart/related; boundary=${separator}`,
        },
        body,
      },
    );

    if (!response.ok) {
      await this.throwApiError(response);
    }

    onProgress?.(100);
    const result = (await response.json()) as YouTubeVideoResponse;
    if (!result.id) {
      throw new Error("YouTube upload succeeded without returning a video ID.");
    }
    return result.id;
  }

  getUrl(id: string): string {
    return `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
  }

  async delete(id: string): Promise<void> {
    const response = await fetch(
      `${YOUTUBE_API_URL}?id=${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${this.accessToken}` },
      },
    );

    if (!response.ok) {
      await this.throwApiError(response);
    }
  }

  private async throwApiError(response: Response): Promise<never> {
    let details: YouTubeErrorResponse | undefined;
    try {
      details = (await response.json()) as YouTubeErrorResponse;
    } catch {
      // Keep the status-based message when the API response is not JSON.
    }

    const reason = details?.error?.errors?.[0]?.reason;
    if (response.status === 403 && reason === "quotaExceeded") {
      throw new QuotaExceededError(
        details?.error?.message ?? "YouTube API daily quota has been exceeded.",
      );
    }

    throw new Error(
      details?.error?.message ?? `YouTube API request failed (${response.status}).`,
    );
  }
}
