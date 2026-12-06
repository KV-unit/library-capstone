import { NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BooksService } from './books.service';
import { Prisma } from '@prisma/client';

describe('BooksService', () => {
  const prisma = {
    book: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    genre: { findUnique: jest.fn() },
    review: { aggregate: jest.fn() },
    $transaction: jest.fn((operations: Promise<unknown>[]) =>
      Promise.all(operations),
    ),
  };

  const service = new BooksService(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.book.findMany.mockResolvedValue([]);
    prisma.book.count.mockResolvedValue(0);
  });

  describe('findAll', () => {
    it('uses no filter and the first page of 10 by default', async () => {
      await service.findAll({});
      expect(prisma.book.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: {}, skip: 0, take: 10 }),
      );
    });

    it('builds the where clause from genreId and search, and applies skip/take', async () => {
      await service.findAll({ genreId: 2, search: 'dune', page: 3, limit: 5 });
      expect(prisma.book.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            genreId: 2,
            OR: [
              { title: { contains: 'dune', mode: 'insensitive' } },
              { author: { contains: 'dune', mode: 'insensitive' } },
            ],
          },
          skip: 10,
          take: 5,
        }),
      );
    });

    it('caps limit at 100 and returns paging metadata', async () => {
      prisma.book.count.mockResolvedValue(250);
      const result = await service.findAll({ limit: 1000 });
      expect(prisma.book.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 100 }),
      );
      expect(result.meta).toEqual({
        total: 250,
        page: 1,
        limit: 100,
        totalPages: 3,
      });
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException for an unknown id', async () => {
      prisma.book.findUnique.mockResolvedValue(null);
      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
      expect(prisma.review.aggregate).not.toHaveBeenCalled();
    });

    it('adds the average rating (one decimal) and the review count', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 3, title: 'Dune' });
      prisma.review.aggregate.mockResolvedValue({
        _avg: { rating: 4.3333 },
        _count: { _all: 3 },
      });

      const book = await service.findOne(3);

      expect(book).toEqual({
        id: 3,
        title: 'Dune',
        averageRating: 4.3,
        reviewCount: 3,
      });

      expect(prisma.review.aggregate).toHaveBeenCalledWith({
        where: { bookId: 3 },
        _avg: { rating: true },
        _count: { _all: true },
      });
    });

    it('gives a null average and a count of 0 for a book nobody has reviewed', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 4 });
      prisma.review.aggregate.mockResolvedValue({
        _avg: { rating: null },
        _count: { _all: 0 },
      });

      const book = await service.findOne(4);

      expect(book).toEqual({
        id: 4,
        averageRating: null,
        reviewCount: 0,
      });
    });
  });

  describe('create', () => {
    const dto = {
      title: 'Dune',
      author: 'Frank Herbert',
      isbn: '9780441172719',
      totalCopies: 4,
      genreId: 2,
    };

    it('rejects a genreId that does not exist', async () => {
      prisma.genre.findUnique.mockResolvedValue(null);

      await expect(service.create(dto)).rejects.toThrow(NotFoundException);

      expect(prisma.book.create).not.toHaveBeenCalled();
    });

    it('starts with every copy available', async () => {
      prisma.genre.findUnique.mockResolvedValue({ id: 2 });
      prisma.book.create.mockResolvedValue({ id: 1 });

      await service.create(dto);

      expect(prisma.book.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            totalCopies: 4,
            availableCopies: 4,
          }),
        }),
      );
    });

    it('converts duplicate book errors into ConflictException', async () => {
      prisma.genre.findUnique.mockResolvedValue({ id: 2 });

      prisma.book.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: 'test',
        }),
      );

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });
  });

  describe('update', () => {
    const existingBook = {
      id: 1,
      title: 'Dune',
      totalCopies: 5,
      availableCopies: 3,
      genreId: 2,
    };

    it('updates book details', async () => {
      prisma.book.findUnique.mockResolvedValue(existingBook);
      prisma.book.update.mockResolvedValue({
        ...existingBook,
        title: 'Dune Messiah',
      });

      await service.update(1, { title: 'Dune Messiah' });

      expect(prisma.book.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1 },
          data: { title: 'Dune Messiah' },
        }),
      );
    });

    it('preserves borrowed copies when totalCopies changes', async () => {
      prisma.book.findUnique.mockResolvedValue(existingBook);
      prisma.book.update.mockResolvedValue({});

      await service.update(1, { totalCopies: 10 });

      expect(prisma.book.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            totalCopies: 10,
            availableCopies: 8,
          },
        }),
      );
    });

    it('rejects lowering totalCopies below the copies that are borrowed', async () => {
      // existingBook: 5 copies in total, 3 on the shelf, so 2 are borrowed.
      prisma.book.findUnique.mockResolvedValue(existingBook);

      await expect(service.update(1, { totalCopies: 1 })).rejects.toThrow(
        ConflictException,
      );

      expect(prisma.book.update).not.toHaveBeenCalled();
    });

    it('allows lowering totalCopies down to exactly the borrowed copies', async () => {
      prisma.book.findUnique.mockResolvedValue(existingBook);
      prisma.book.update.mockResolvedValue({});

      await service.update(1, { totalCopies: 2 });

      expect(prisma.book.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            totalCopies: 2,
            availableCopies: 0,
          },
        }),
      );
    });

    it('throws NotFoundException when the book does not exist', async () => {
      prisma.book.findUnique.mockResolvedValue(null);

      await expect(
        service.update(999, { title: 'Unknown' }),
      ).rejects.toThrow(NotFoundException);

      expect(prisma.book.update).not.toHaveBeenCalled();
    });

    it('rejects an update with a nonexistent genre', async () => {
      prisma.book.findUnique.mockResolvedValue(existingBook);
      prisma.genre.findUnique.mockResolvedValue(null);

      await expect(service.update(1, { genreId: 999 })).rejects.toThrow(
        NotFoundException,
      );

      expect(prisma.book.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('deletes an existing book', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 1 } as any);
      prisma.book.delete.mockResolvedValue({ id: 1 } as any);

      await expect(service.remove(1)).resolves.toEqual({ id: 1 });

      expect(prisma.book.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('throws NotFoundException when the book does not exist', async () => {
      prisma.book.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);

      expect(prisma.book.delete).not.toHaveBeenCalled();
    });

    it('throws ConflictException when a book has existing borrow requests', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 1 });

      prisma.book.delete.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError(
          'Foreign key constraint failed',
          {
            code: 'P2003',
            clientVersion: 'test',
          },
        ),
      );

      await expect(service.remove(1)).rejects.toThrow(ConflictException);
    });

    it('rethrows unexpected database errors', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 1 });

      const error = new Error('Database unavailable');
      prisma.book.delete.mockRejectedValue(error);

      await expect(service.remove(1)).rejects.toThrow(error);
    });
  });
});
