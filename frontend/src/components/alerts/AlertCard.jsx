import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Bell, Trash2 } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function AlertCard({ alert, onDelete }) {
  const { t } = useTranslation();

  return (
    <Card className="agri-card-interactive h-full flex flex-col justify-between">
      <div>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell size={17} className="theme-brand-text" />
            <span>{t(`crops_list.${alert.commodity}`, alert.commodity)}</span>
          </CardTitle>
          <Badge variant={alert.triggered ? 'warning' : 'success'}>
            {alert.triggered ? t('alerts.triggered') : t('alerts.active')}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="theme-body">
            <span className="theme-subtle">{t('alerts.market')}: </span>
            <span className="font-semibold theme-heading">{alert.market || t('common.any')}</span>
          </p>
          <p className="theme-body">
            <span className="theme-subtle">{t('alerts.target_price')}: </span>
            <span className="font-bold theme-brand-text">₹{alert.target_price}</span>{' '}
            <span className="text-xs theme-subtle">
              ({alert.alert_type === 'above' ? t('alerts.above') : t('alerts.below')})
            </span>
          </p>
        </CardContent>
      </div>
      <CardFooter>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => onDelete(alert.id)}
          aria-label={t('common.delete')}
        >
          <Trash2 size={15} />
          <span>{t('common.delete')}</span>
        </Button>
      </CardFooter>
    </Card>
  );
}
