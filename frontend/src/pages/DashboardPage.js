import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { getDashboardStats } from '../utils/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Users, BookOpen, GraduationCap, UserCheck } from 'lucide-react';

const DashboardPage = () => {
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await getDashboardStats();
      setStats(data);
    } catch (error) {
      // Error handled silently - could integrate with error tracking service
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const statCards = [
    {
      title: t('total_learners'),
      value: stats?.total_learners || 0,
      icon: Users,
      color: '#002FA7',
      testId: 'dashboard-total-learners-stat'
    },
    {
      title: t('active_learners'),
      value: stats?.active_learners || 0,
      icon: UserCheck,
      color: '#2A9D8F',
      testId: 'dashboard-active-learners-stat'
    },
    {
      title: t('total_programs'),
      value: stats?.total_programs || 0,
      icon: BookOpen,
      color: '#002FA7',
      testId: 'dashboard-total-programs-stat'
    },
    {
      title: t('total_modules'),
      value: stats?.total_modules || 0,
      icon: GraduationCap,
      color: '#002FA7',
      testId: 'dashboard-total-modules-stat'
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div data-testid="dashboard-page">
      <h1 className="text-4xl tracking-tighter sm:text-5xl font-semibold text-[#09090B] mb-8">
        {t('dashboard')}
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {statCards.map((stat) => (
          <Card
            key={stat.title}
            className="border-[#E4E4E7] shadow-sm hover:shadow-md transition-shadow"
            data-testid={stat.testId}
          >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-[#71717A] tracking-tight">
                {stat.title}
              </CardTitle>
              <stat.icon className="w-5 h-5" style={{ color: stat.color }} strokeWidth={1.5} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold text-[#09090B]">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-[#E4E4E7]">
          <CardHeader>
            <CardTitle className="text-xl tracking-tight font-medium">
              {t('recent_activity')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[#71717A]">
              {t('no_recent_activity')}
            </p>
          </CardContent>
        </Card>

        <Card className="border-[#E4E4E7]">
          <CardHeader>
            <CardTitle className="text-xl tracking-tight font-medium">
              {t('quick_actions')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-[#71717A]">
              {t('use_navigation_menu')}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DashboardPage;