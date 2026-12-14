import { Router, type Request } from "express";
import { z } from "zod";
import { HttpProblem } from "../problem.js";
import { postSorts } from "./post.js";
import type { PostService } from "./post-service.js";

const postText = z.string().trim().refine((value) => !value.includes("\u0000"), "Remove unsupported null characters.");

const postInput = z.strictObject({
  title: postText.min(3, "Enter a title with at least 3 characters.")
    .max(150, "Keep the title to 150 characters or fewer."),
  content: postText.min(10, "Enter at least 10 characters of content.")
    .max(20_000, "Keep the content to 20,000 characters or fewer."),
  author: postText.min(2, "Enter an author name with at least 2 characters.")
    .max(80, "Keep the author name to 80 characters or fewer."),
});

const postUpdate = postInput.extend({
  version: z.number().int().min(1).max(2_147_483_647),
});

const positiveInteger = z.string().regex(/^[1-9][0-9]*$/, "Enter a positive integer.").transform(Number);
const listQuery = z.strictObject({
  page: positiveInteger.pipe(z.number().int().max(1_000_000)).default(1),
  pageSize: positiveInteger.pipe(z.number().int().max(100)).default(10),
  q: postText.max(120).optional(),
  sort: z.enum(postSorts).optional(),
});
const postId = z.uuid({ error: "Enter a valid post ID." });
const noQuery = z.strictObject({});

function validate<T>(schema: z.ZodType<T>, value: unknown, title: string): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  const errors: Record<string, string[]> = Object.create(null);
  for (const issue of result.error.issues) {
    const key = issue.path.join(".") || "_";
    (errors[key] ??= []).push(issue.message);
  }

  throw new HttpProblem(400, "validation_error", title, "One or more fields are invalid.", errors);
}

function readBody<T>(req: Request, schema: z.ZodType<T>) {
  if (!req.is("application/json")) {
    throw new HttpProblem(415, "unsupported_media_type", "Unsupported media type", "Send an application/json body.");
  }
  return validate(schema, req.body, "Invalid request body");
}

export function createPostRoutes(service: PostService) {
  const router = Router();

  router.get("/", async (req, res) => {
    const options = validate(listQuery, req.query, "Invalid query parameters");
    res.json(await service.list(options));
  });

  router.post("/", async (req, res) => {
    validate(noQuery, req.query, "Invalid query parameters");
    const post = await service.create(readBody(req, postInput));
    res.location(`/api/posts/${post.id}`).status(201).json(post);
  });

  router.param("id", (req, _res, next, id) => {
    validate(postId, id, "Invalid post ID");
    validate(noQuery, req.query, "Invalid query parameters");
    next();
  });

  router.get("/:id", async (req, res) => {
    res.json(await service.get(req.params.id));
  });

  router.put("/:id", async (req, res) => {
    res.json(await service.update(req.params.id, readBody(req, postUpdate)));
  });

  router.delete("/:id", async (req, res) => {
    await service.delete(req.params.id);
    res.status(204).end();
  });

  return router;
}
