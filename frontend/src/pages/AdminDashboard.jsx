import { useEffect, useState } from 'react';
import { getAnalytics } from '../services/admin.service';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useTranslation } from '../hooks/useTranslation';
import Loader from '../components/ui/loader';

export default function AdminDashboard() {
  const { t } = useTranslation();
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    getAnalytics()
      .then(setAnalytics)
      .catch((err) => console.error('Failed to load analytics', err));
  }, []);

  if (!analytics) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader />
      </div>
    );
  }

  return (
    <div className="py-8 md:py-10 animate-fade-in">
      <div className="container mx-auto px-4 max-w-7xl space-y-8">
        <h1 className="font-heading text-3xl md:text-4xl font-bold theme-heading">
          {t('admin.title')}
        </h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { label: t('admin.total_users'), value: analytics.totalUsers, cls: 'theme-brand-text' },
            { label: t('admin.active_schemes'), value: analytics.activeSchemes, cls: 'text-emerald-600 dark:text-emerald-400' },
            { label: t('admin.active_alerts'), value: analytics.activeAlerts, cls: 'text-amber-600 dark:text-amber-400' },
            { label: t('admin.applications'), value: analytics.totalApplications, cls: 'theme-heading' },
          ].map((stat, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-bold theme-subtle uppercase tracking-wider">
                  {stat.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className={`text-3xl font-bold ${stat.cls}`}>{stat.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.registrations_chart')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.registrations}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                    <XAxis dataKey="date" stroke="var(--chart-axis)" tick={{ fontSize: 12 }} />
                    <YAxis stroke="var(--chart-axis)" tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--chart-tooltip-bg)',
                        border: '1px solid var(--border-strong)',
                        borderRadius: '12px',
                        color: 'var(--chart-tooltip-text)',
                      }}
                    />
                    <Bar dataKey="count" fill="var(--chart-bar)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('admin.top_commodities')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analytics.topCommodities?.map((c, i) => (
                  <div
                    key={i}
                    className="theme-panel-muted flex items-center justify-between p-3.5 rounded-xl"
                  >
                    <span className="font-semibold text-sm theme-heading">
                      {t(`crops_list.${c.commodity}`, c.commodity)}
                    </span>
                    <span className="theme-brand-chip px-3 py-1 rounded-full font-bold text-xs">
                      {t('admin.searches_count', { count: c.count })}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
