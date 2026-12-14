import { Prisma, type PrismaClient } from "../generated/prisma/client.js";
import type { Post, PostInput, PostListOptions, PostPage, PostRepository, PostSort, PostUpdate, UpdateResult } from "./post.js";

const orderBySort: Record<PostSort, Prisma.PostOrderByWithRelationInput[]> = {
  updated: [{ updatedAt: "desc" }, { id: "desc" }],
  newest: [{ createdAt: "desc" }, { id: "desc" }],
  oldest: [{ createdAt: "asc" }, { id: "asc" }],
};

export class PrismaPostRepository implements PostRepository {
  constructor(private readonly db: PrismaClient) {}

  async list({ page, pageSize, q, sort = "updated" }: PostListOptions): Promise<PostPage> {
    // Prisma uses ILIKE for this filter. Treat pattern characters as literal search text.
    const contains = q?.replace(/[\\%_]/g, "\\$&");
    const where: Prisma.PostWhereInput | undefined = contains ? {
      OR: [
        { title: { contains, mode: "insensitive" } },
        { author: { contains, mode: "insensitive" } },
        { content: { contains, mode: "insensitive" } },
      ],
    } : undefined;
    const [data, total] = await this.db.$transaction(
      [
        this.db.post.findMany({
          where,
          orderBy: orderBySort[sort],
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        this.db.post.count({ where }),
      ],
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );

    return { data, meta: { page, pageSize, total } };
  }

  find(id: string): Promise<Post | null> {
    return this.db.post.findUnique({ where: { id } });
  }

  create(data: PostInput): Promise<Post> {
    return this.db.post.create({ data });
  }

  async update(id: string, { version, ...data }: PostUpdate): Promise<UpdateResult> {
    const [post] = await this.db.post.updateManyAndReturn({
      where: { id, version },
      data: { ...data, version: { increment: 1 } },
    });

    if (post) return { status: "updated", post };

    const existing = await this.db.post.findUnique({ where: { id }, select: { id: true } });
    return existing ? { status: "conflict" } : { status: "missing" };
  }

  async delete(id: string): Promise<boolean> {
    try {
      await this.db.post.delete({ where: { id } });
      return true;
    } catch (error) {
      if (isMissingRecord(error)) return false;
      throw error;
    }
  }
}

function isMissingRecord(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025";
}
