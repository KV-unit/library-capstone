import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

describe('UsersService.summary', () => {
  const prisma = {
    user: { findUnique: jest.fn() },
    borrowRequest: { count: jest.fn(), findMany: jest.fn(), aggregate: jest.fn() },
    booking: { count: jest.fn() },
  };
  const service = new UsersService(prisma as unknown as PrismaService);
  const now = new Date('2026-06-20T15:00:00.000Z');

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.borrowRequest.count.mockResolvedValue(0);
    prisma.borrowRequest.findMany.mockResolvedValue([]);
    prisma.borrowRequest.aggregate.mockResolvedValue({ _sum: { fineAmount: null } });
    prisma.booking.count.mockResolvedValue(0);
  });

  it('is all zeros for a patron who has done nothing', async () => {
    const result = await service.summary(5, now);
    expect(result).toEqual({ openRequests: 0, borrowedNow: 0, overdue: 0, totalFines: 0, upcomingBookings: 0 });
  });

  it('counts only this patron\'s own records', async () => {
    await service.summary(5, now);
    expect(prisma.borrowRequest.count).toHaveBeenCalledWith({ where: { userId: 5, status: 'PENDING' } });
    expect(prisma.borrowRequest.findMany).toHaveBeenCalledWith({ where: { userId: 5, status: 'APPROVED' }, select: { dueDate: true } });
    expect(prisma.borrowRequest.aggregate).toHaveBeenCalledWith({ where: { userId: 5, status: 'RETURNED' }, _sum: { fineAmount: true } });
    expect(prisma.booking.count).toHaveBeenCalledWith({
      where: { userId: 5, status: 'CONFIRMED', date: { gte: new Date('2026-06-20T00:00:00.000Z') } },
    });
  });

  it('reports open requests and upcoming bookings', async () => {
    prisma.borrowRequest.count.mockResolvedValue(3);
    prisma.booking.count.mockResolvedValue(2);
    const result = await service.summary(5, now);
    expect(result.openRequests).toBe(3);
    expect(result.upcomingBookings).toBe(2);
  });

  it('does not call a book overdue until its due day has passed', async () => {
    prisma.borrowRequest.findMany.mockResolvedValue([
      { dueDate: new Date('2026-06-20T08:00:00.000Z') },
      { dueDate: new Date('2026-06-25T08:00:00.000Z') },
    ]);
    const result = await service.summary(5, now);
    expect(result.borrowedNow).toBe(2);
    expect(result.overdue).toBe(0);
    expect(result.totalFines).toBe(0);
  });

  it('adds the fine building up on overdue books to the fines already charged', async () => {
    prisma.borrowRequest.findMany.mockResolvedValue([
      { dueDate: new Date('2026-06-10T08:00:00.000Z') },
      { dueDate: new Date('2026-06-18T08:00:00.000Z') },
      { dueDate: new Date('2026-07-01T08:00:00.000Z') },
    ]);
    prisma.borrowRequest.aggregate.mockResolvedValue({ _sum: { fineAmount: 1.25 } });
    const result = await service.summary(5, now);
    expect(result.borrowedNow).toBe(3);
    expect(result.overdue).toBe(2);
    // 10 days late = 5.00, 2 days late = 1.00, plus 1.25 already charged on returned books
    expect(result.totalFines).toBe(7.25);
  });

  it('ignores an approved loan that somehow has no due date', async () => {
    prisma.borrowRequest.findMany.mockResolvedValue([{ dueDate: null }]);
    const result = await service.summary(5, now);
    expect(result.borrowedNow).toBe(1);
    expect(result.overdue).toBe(0);
  });
});

describe('UsersService.findProfile', () => {
  const prisma = { user: { findUnique: jest.fn() } };
  const service = new UsersService(prisma as unknown as PrismaService);

  it('answers 404 for an unknown user', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.findProfile(1)).rejects.toThrow(NotFoundException);
  });

  it('never selects the password', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 1 });
    await service.findProfile(1);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 1 },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });
  });
});
