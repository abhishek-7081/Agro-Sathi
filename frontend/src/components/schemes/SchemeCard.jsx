import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Link } from 'react-router-dom';
import { useTranslation } from '../../hooks/useTranslation';
import TranslatedText from '../common/TranslatedText';

const categoryVariants = {
  subsidy: 'default',
  loan: 'info',
  insurance: 'warning',
  training: 'success',
  other: 'secondary',
};

export default function SchemeCard({ scheme }) {
  const { t } = useTranslation();
  const variant = categoryVariants[scheme.category?.toLowerCase?.()] || 'default';
  const categoryLabel = t(`schemes.categories.${scheme.category}`, scheme.category || 'General');

  return (
    <Card className="agri-card-interactive h-full flex flex-col justify-between">
      <div>
        <CardHeader className="flex flex-row items-start justify-between gap-2">
          <CardTitle className="text-base sm:text-lg theme-heading leading-snug">
            <TranslatedText text={scheme.name} />
          </CardTitle>
          {scheme.category && (
            <Badge variant={variant} className="flex-shrink-0">
              {categoryLabel}
            </Badge>
          )}
        </CardHeader>
        <CardContent>
          <p className="text-sm theme-subtle line-clamp-3 leading-relaxed">
            <TranslatedText text={scheme.description || t('schemes.no_description')} />
          </p>
          {scheme.state_specific && (
            <p className="text-xs theme-brand-text font-semibold mt-3">
              {t('schemes.state')}: {scheme.state_specific}
            </p>
          )}
        </CardContent>
      </div>
      <CardFooter>
        <Link to={`/schemes/${scheme.id}`}>
          <Button variant="outline" size="sm">
            {t('schemes.view_more')}
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}
