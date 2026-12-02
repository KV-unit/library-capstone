import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ReviewsService, roundAverage } from './reviews.service';

describe('ReviewsService', () => {
  const prisma = {
    book: { findUnique: jest.fn() },
    review: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      aggregate: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
  };
  const service = new ReviewsService(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.book.findUnique.mockResolvedValue({ id: 7 });
    prisma.review.create.mockImplementation(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve({ id: 1, ...data, user: { id: data.userId, name: 'Pat' } }),
    );
    prisma.review.findMany.mockResolvedValue([]);
    prisma.review.count.mockResolvedValue(0);
    prisma.review.aggregate.mockResolvedValue({ _avg: { rating: null } });
    prisma.review.update.mockImplementation(({ data }: { data: Record<string, unknown> }) => Promise.resolve({ id: 1, ...data }));
    prisma.review.delete.mockResolvedValue({});
  });

  describe('roundAverage', () => {
    it('rounds to one decimal and keeps null for no reviews', () => {
      expect(roundAverage(4.25)).toBe(4.3);
      expect(roundAverage(3)).toBe(3);
      expect(roundAverage(null)).toBe(null);
      expect(roundAverage(undefined)).toBe(null);
    });
  });

  describe('create', () => {
    it('saves the review for the logged-in user and book, and trims the comment', async () => {
      const review = await service.create(5, 7, { rating: 4, comment: '  Great read  ' });
      expect(prisma.review.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: { bookId: 7, userId: 5, rating: 4, comment: 'Great read' } }),
      );
      expect(review.rating).toBe(4);
    });

    it('stores a blank comment as null', async () => {
      await service.create(5, 7, { rating: 5, comment: '   ' });
      expect(prisma.review.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: { bookId: 7, userId: 5, rating: 5, comment: null } }),
      );
    });

    it('answers 404 for a book that does not exist, and saves nothing', async () => {
      prisma.book.findUnique.mockResolvedValue(null);
      await expect(service.create(5, 99, { rating: 4 })).rejects.toThrow(NotFoundException);
      expect(prisma.review.create).not.toHaveBeenCalled();
    });

    it('answers 409 when the patron has already reviewed the book', async () => {
      prisma.review.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', { code: 'P2002', clientVersion: 'test' }),
      );
      await expect(service.create(5, 7, { rating: 4 })).rejects.toThrow(ConflictException);
    });

    it('lets other database errors through unchanged', async () => {
      const boom = new Error('connection lost');
      prisma.review.create.mockRejectedValue(boom);
      await expect(service.create(5, 7, { rating: 4 })).rejects.toThrow(Error);
    });
  });

  describe('findForBook', () => {
    it('returns the page, the total and the rounded average', async () => {
      prisma.review.findMany.mockResolvedValue([{ id: 1 }, { id: 2 }]);
      prisma.review.count.mockResolvedValue(12);
      prisma.review.aggregate.mockResolvedValue({ _avg: { rating: 3.6667 } });
      const result = await service.findForBook(7, { page: 2, limit: 5 });
      expect(result).toEqual({ items: [{ id: 1 }, { id: 2 }], total: 12, averageRating: 3.7, page: 2, limit: 5 });
      expect(prisma.review.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { bookId: 7 }, skip: 5, take: 5 }));
    });

    it('uses page 1 of 10 by default, and keeps the page size between 1 and 50', async () => {
      await service.findForBook(7, {});
      expect(prisma.review.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 0, take: 10 }));
      const big = await service.findForBook(7, { page: 0, limit: 500 });
      expect(big.page).toBe(1);
      expect(big.limit).toBe(50);
    });

    it('has a null average when there are no reviews', async () => {
      const result = await service.findForBook(7, {});
      expect(result.averageRating).toBe(null);
      expect(result.total).toBe(0);
    });

    it('answers 404 for a book that does not exist', async () => {
      prisma.book.findUnique.mockResolvedValue(null);
      await expect(service.findForBook(99, {})).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('lets the author change the rating and the comment', async () => {
      prisma.review.findUnique.mockResolvedValue({ id: 1, userId: 5 });
      await service.update(1, 5, { rating: 2, comment: ' meh ' });
      expect(prisma.review.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 1 }, data: { rating: 2, comment: 'meh' } }),
      );
    });

    it('changes only the fields that were sent', async () => {
      prisma.review.findUnique.mockResolvedValue({ id: 1, userId: 5 });
      await service.update(1, 5, { rating: 3 });
      expect(prisma.review.update).toHaveBeenCalledWith(expect.objectContaining({ data: { rating: 3 } }));
    });

    it('answers 403 when someone else tries to edit it, even a librarian', async () => {
      prisma.review.findUnique.mockResolvedValue({ id: 1, userId: 5 });
      await expect(service.update(1, 6, { rating: 1 })).rejects.toThrow(ForbiddenException);
      expect(prisma.review.update).not.toHaveBeenCalled();
    });

    it('answers 404 for a review that does not exist', async () => {
      prisma.review.findUnique.mockResolvedValue(null);
      await expect(service.update(1, 5, { rating: 1 })).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('lets the author delete their review', async () => {
      prisma.review.findUnique.mockResolvedValue({ id: 1, userId: 5 });
      const result = await service.remove(1, 5, Role.PATRON);
      expect(result).toEqual({ deleted: true, id: 1 });
      expect(prisma.review.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('lets a librarian delete anyone\'s review', async () => {
      prisma.review.findUnique.mockResolvedValue({ id: 1, userId: 5 });
      await service.remove(1, 9, Role.LIBRARIAN);
      expect(prisma.review.delete).toHaveBeenCalledTimes(1);
    });

    it('answers 403 when another patron tries to delete it', async () => {
      prisma.review.findUnique.mockResolvedValue({ id: 1, userId: 5 });
      await expect(service.remove(1, 6, Role.PATRON)).rejects.toThrow(ForbiddenException);
      expect(prisma.review.delete).not.toHaveBeenCalled();
    });

    it('answers 404 for a review that does not exist', async () => {
      prisma.review.findUnique.mockResolvedValue(null);
      await expect(service.remove(1, 5, Role.PATRON)).rejects.toThrow(NotFoundException);
    });
  });
});
