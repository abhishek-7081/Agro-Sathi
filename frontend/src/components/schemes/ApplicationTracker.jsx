import { useEffect, useState } from 'react';
import { getUserApplications } from '../../services/user.service';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Calendar, MapPin, DollarSign } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function ApplicationTracker() {
  const { t } = useTranslation();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = async () => {
    try {
      const data = await getUserApplications();
      setApplications(Array.isArray(data) ? data : data?.data || []);
    } catch (error) {
      console.error('Failed to load applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const statusVariants = {
    pending: 'warning',
    approved: 'success',
    rejected: 'danger',
    completed: 'info',
  };

  if (loading) {
    return <div className="text-center py-6 theme-subtle">{t('common.loading')}</div>;
  }

  return (
    <div className="space-y-4">
      {applications.length === 0 ? (
        <div className="text-center py-8 theme-subtle">
          <p>{t('profile.no_applications')}</p>
        </div>
      ) : (
        applications.map((app) => (
          <Card key={app.id}>
            <CardHeader>
              <div className="flex justify-between items-start gap-3">
                <div>
                  <CardTitle className="text-lg">{app.scheme_name}</CardTitle>
                  <p className="text-xs theme-subtle">{app.scheme_code}</p>
                </div>
                <Badge variant={statusVariants[app.status] || 'warning'}>
                  {t(`schemes.${app.status}`, app.status)}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center gap-2.5">
                  <Calendar size={16} className="theme-subtle" />
                  <div>
                    <p className="text-xs theme-subtle">{t('profile.applied_on')}</p>
                    <p className="font-semibold text-sm theme-heading">
                      {new Date(app.applied_date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <DollarSign size={16} className="theme-subtle" />
                  <div>
                    <p className="text-xs theme-subtle">{t('profile.amount')}</p>
                    <p className="font-semibold text-sm theme-heading">
                      ₹{app.amount?.toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <MapPin size={16} className="theme-subtle" />
                  <div>
                    <p className="text-xs theme-subtle">{t('profile.district')}</p>
                    <p className="font-semibold text-sm theme-heading">{app.district}</p>
                  </div>
                </div>
              </div>
              {app.remarks && (
                <div className="mt-4 p-3 theme-panel-muted rounded-xl">
                  <p className="text-xs theme-subtle font-semibold">{t('profile.remarks')}:</p>
                  <p className="text-sm theme-body mt-0.5">{app.remarks}</p>
                </div>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
