import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

// Show the reviewer's name, never their email or password hash.
const INCLUDE = { user: { select: { id: true, name: true } } } satisfies Prisma.ReviewInclude;

// The average rating to one decimal place, or null when there are no reviews yet.
export function roundAverage(value: number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  return Math.round(value * 10) / 10;
}

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  // POST /books/:bookId/reviews
  async create(userId: number, bookId: number, dto: CreateReviewDto) {
    await this.assertBookExists(bookId);
    try {
      return await this.prisma.review.create({
        data: { bookId, userId, rating: dto.rating, comment: dto.comment?.trim() || null },
        include: INCLUDE,
      });
    } catch (error) {
      // P2002: the unique pair (bookId, userId) already exists, so this patron has reviewed the book.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('You have already reviewed this book');
      }
      throw error;
    }
  }

  // GET /books/:bookId/reviews?page=1&limit=10
  async findForBook(bookId: number, params: { page?: number; limit?: number }) {
    await this.assertBookExists(bookId);
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(50, Math.max(1, params.limit ?? 10));

    const [items, total, stats] = await this.prisma.$transaction([
      this.prisma.review.findMany({
        where: { bookId },
        include: INCLUDE,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.review.count({ where: { bookId } }),
      this.prisma.review.aggregate({ where: { bookId }, _avg: { rating: true } }),
    ]);

    return { items, total, averageRating: roundAverage(stats._avg.rating), page, limit };
  }

  // PATCH /reviews/:id: only the author can edit their own review.
  async update(id: number, userId: number, dto: UpdateReviewDto) {
    const review = await this.findOrFail(id);
    if (review.userId !== userId) throw new ForbiddenException('You can only edit your own review');
    const data: Prisma.ReviewUpdateInput = {};
    if (dto.rating !== undefined) data.rating = dto.rating;
    if (dto.comment !== undefined) data.comment = dto.comment.trim() || null;
    return this.prisma.review.update({ where: { id }, data, include: INCLUDE });
  }

  // DELETE /reviews/:id: the author, or any librarian (to remove an abusive review).
  async remove(id: number, userId: number, role: Role) {
    const review = await this.findOrFail(id);
    if (review.userId !== userId && role !== Role.LIBRARIAN) {
      throw new ForbiddenException('You can only delete your own review');
    }
    await this.prisma.review.delete({ where: { id } });
    return { deleted: true, id };
  }

  private async findOrFail(id: number) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException(`Review ${id} not found`);
    return review;
  }

  private async assertBookExists(bookId: number) {
    const book = await this.prisma.book.findUnique({ where: { id: bookId }, select: { id: true } });
    if (!book) throw new NotFoundException(`Book ${bookId} not found`);
  }
}
