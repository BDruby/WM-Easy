import React from 'react';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import {
  Inbox,
  Package,
  FileText,
  Sparkles,
  TrendingUp,
  Clock,
  ArrowRight,
  Send,
  Plus,
  Users,
  AlertCircle
} from 'lucide-react';
import DashboardClientWrapper from '@/components/admin/DashboardClientWrapper';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  let inquiryCount = 0;
  let unreadInquiries = 0;
  let productCount = 0;
  let articleCount = 0;
  let aiTaskCount = 0;
  let subscribersCount = 0;
  let recentInquiries: any[] = [];
  let dbError = false;

  try {
    const results = await Promise.all([
      prisma.inquiry.count().catch(() => 0),
      prisma.inquiry.count({ where: { isRead: false } }).catch(() => 0),
      prisma.product.count().catch(() => 0),
      prisma.article.count().catch(() => 0),
      prisma.aiSeoTask.count().catch(() => 0),
      prisma.subscriber.count().catch(() => 0),
      prisma.inquiry.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { product: true },
      }).catch(() => []),
    ]);

    inquiryCount = results[0];
    unreadInquiries = results[1];
    productCount = results[2];
    articleCount = results[3];
    aiTaskCount = results[4];
    subscribersCount = results[5];
    recentInquiries = results[6];
  } catch (err) {
    console.warn('[Admin Dashboard] Database query catch fallback:', err);
    dbError = true;
  }

  const stats = {
    inquiryCount,
    unreadInquiries,
    productCount,
    articleCount,
    aiTaskCount,
    subscribersCount,
    recentInquiries,
    dbError,
  };

  return <DashboardClientWrapper stats={stats} />;
}
