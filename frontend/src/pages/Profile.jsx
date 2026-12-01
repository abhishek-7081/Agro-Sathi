import { useAuth } from '../context/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import EditProfile from '../components/profile/EditProfile';
import ChangePassword from '../components/profile/ChangePassword';
import NotificationSettings from '../components/profile/NotificationSettings';
import ApplicationHistory from '../components/profile/ApplicationHistory';
import AlertHistory from '../components/profile/AlertHistory';
import VehicleManager from '../components/shipments/VehicleManager';
import { User, Lock, Bell, FileText, History, Truck } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';

export default function Profile() {
  const { user } = useAuth();
  const { t } = useTranslation();

  return (
    <div className="py-8 md:py-10 animate-fade-in">
      <div className="container mx-auto px-4 max-w-5xl space-y-6">
        <div className="agri-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-20 h-20 rounded-2xl theme-button flex items-center justify-center text-white text-3xl font-bold shadow-agri flex-shrink-0">
            {user?.fullName?.charAt(0)?.toUpperCase() || 'F'}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-heading text-2xl sm:text-3xl font-bold theme-heading truncate">
              {user?.fullName || t('common.farmer')}
            </h1>
            <p className="theme-subtle text-sm sm:text-base mt-0.5">
              {[user?.village, user?.district, user?.state].filter(Boolean).join(', ') ||
                t('dashboard.your_area')}
            </p>
          </div>
        </div>

        <div className="agri-card overflow-hidden">
          <Tabs defaultValue="edit" className="w-full">
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-6 gap-1.5 theme-surface-soft p-2.5">
              <TabsTrigger value="edit" className="flex items-center justify-center gap-2">
                <User size={16} />
                <span className="truncate">{t('profile.title')}</span>
              </TabsTrigger>
              <TabsTrigger value="vehicles" className="flex items-center justify-center gap-2">
                <Truck size={16} />
                <span className="truncate">My Vehicles</span>
              </TabsTrigger>
              <TabsTrigger value="password" className="flex items-center justify-center gap-2">
                <Lock size={16} />
                <span className="truncate">{t('profile.password')}</span>
              </TabsTrigger>
              <TabsTrigger value="notifications" className="flex items-center justify-center gap-2">
                <Bell size={16} />
                <span className="truncate">{t('profile.notifications')}</span>
              </TabsTrigger>
              <TabsTrigger value="applications" className="flex items-center justify-center gap-2">
                <FileText size={16} />
                <span className="truncate">{t('profile.applications')}</span>
              </TabsTrigger>
              <TabsTrigger value="alerts" className="flex items-center justify-center gap-2 col-span-2 sm:col-span-1">
                <History size={16} />
                <span className="truncate">{t('profile.history')}</span>
              </TabsTrigger>
            </TabsList>

            <div className="p-6 md:p-8">
              <TabsContent value="edit" className="mt-0">
                <EditProfile user={user} />
              </TabsContent>
              <TabsContent value="vehicles" className="mt-0">
                <VehicleManager />
              </TabsContent>
              <TabsContent value="password" className="mt-0">
                <ChangePassword />
              </TabsContent>
              <TabsContent value="notifications" className="mt-0">
                <NotificationSettings />
              </TabsContent>
              <TabsContent value="applications" className="mt-0">
                <ApplicationHistory />
              </TabsContent>
              <TabsContent value="alerts" className="mt-0">
                <AlertHistory />
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
