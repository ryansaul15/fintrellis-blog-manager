import type { ErrorRequestHandler } from "express";
import { PostNotFound, PostVersionConflict } from "./posts/post-service.js";

type FieldErrors = Record<string, string[]>;

export class HttpProblem extends Error {
  constructor(
    readonly status: number,
    readonly type: string,
    readonly title: string,
    detail: string,
    readonly errors?: FieldErrors,
  ) {
    super(detail);
  }
}

function asProblem(error: unknown) {
  if (error instanceof HttpProblem) return error;
  if (error instanceof PostNotFound) {
    return new HttpProblem(404, "post_not_found", "Post not found", error.message);
  }

  if (error instanceof PostVersionConflict) {
    return new HttpProblem(409, "post_version_conflict", "Post has changed", error.message);
  }

  const parserError = error as { type?: string } | null;
  switch (parserError?.type) {
    case "entity.parse.failed":
      return new HttpProblem(400, "invalid_json", "Invalid JSON", "Send a valid JSON request body.");
    case "entity.too.large":
      return new HttpProblem(413, "payload_too_large", "Request too large", "Reduce the size of the request body.");
    case "charset.unsupported":
    case "encoding.unsupported":
      return new HttpProblem(415, "unsupported_media_type", "Unsupported media type", "Send a UTF-8 JSON body.");
    case "request.aborted":
    case "request.size.invalid":
      return new HttpProblem(400, "invalid_request", "Invalid request", "The request body could not be read.");
    default:
      if (error instanceof URIError) {
        return new HttpProblem(400, "invalid_request", "Invalid request", "The URL contains an invalid escape sequence.");
      }
      return new HttpProblem(500, "internal_error", "Internal server error", "Something went wrong. Please try again.");
  }
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const problem = asProblem(error);
  if (problem.status >= 500) {
    res.locals.log.error({ errorName: error?.name, errorCode: error?.code }, "Request failed");
  }

  res.status(problem.status).type("application/problem+json").json({
    type: problem.type,
    title: problem.title,
    status: problem.status,
    detail: problem.message,
    errors: problem.errors,
    requestId: res.locals.requestId,
  });
};
