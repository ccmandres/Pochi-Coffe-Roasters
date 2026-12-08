import Link from 'next/link';
import { Plus, Video, VideoOff } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';

export const metadata = { title: 'Recetas' };

export default async function AdminRecipesPage() {
  const { supabase } = await requireAdmin();
  const { data: recipes, error } = await supabase
    .from('recipes')
    .select('id, slug, name, summary, image_url, video_url, active, sort_order')
    .order('sort_order');
  if (error) throw new Error(error.message);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-pochi-blue">Recetas</h1>
          <p className="text-sm text-pochi-gray mt-1">Explicación, video y recomendaciones de cada método de preparación.</p>
        </div>
        <Link
          href="/admin/recetas/nueva"
          className="inline-flex items-center gap-2 bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold px-5 py-2.5 rounded-xl text-sm shrink-0"
        >
          <Plus className="w-4 h-4" /> Nueva receta
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-pochi-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-pochi-cream text-left text-xs uppercase tracking-wider text-pochi-gray">
            <tr>
              <th className="px-4 py-3">Receta</th>
              <th className="px-4 py-3">Video</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-pochi-border">
            {recipes.map((r) => (
              <tr key={r.id} className="hover:bg-pochi-cream/60">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {r.image_url && <img src={r.image_url} alt="" className="w-12 h-12 rounded-lg object-cover" />}
                    <div>
                      <p className="font-semibold text-pochi-dark">{r.name}</p>
                      {r.summary && <p className="text-xs text-pochi-gray">{r.summary}</p>}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  {r.video_url ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <Video className="w-4 h-4" /> Publicado
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                      <VideoOff className="w-4 h-4" /> Falta video
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                      r.active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-100 text-gray-600 border-gray-200'
                    }`}
                  >
                    {r.active ? 'Visible' : 'Oculta'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/recetas/${r.id}`} className="text-xs font-semibold text-pochi-orange hover:text-pochi-orange-hover">
                    Editar
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
