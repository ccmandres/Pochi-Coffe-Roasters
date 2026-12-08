import { requireAdmin } from '@/lib/auth';
import SettingsForm from '@/components/admin/SettingsForm';

export const metadata = { title: 'Configuración' };

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const { data: settings, error } = await supabase.from('store_settings').select('*').eq('id', 1).single();
  if (error) throw new Error(error.message);

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-3xl font-serif font-bold text-pochi-blue">Configuración</h1>
      <SettingsForm settings={settings} />
    </div>
  );
}
