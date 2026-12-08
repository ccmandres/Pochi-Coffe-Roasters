import { ExternalLink, PlayCircle, Video } from 'lucide-react';
import { getVideoEmbed } from '@/lib/video';

// Video de la receta: incrusta YouTube / Instagram / TikTok / Vimeo;
// para otros links muestra un botón, y sin video un aviso de "próximamente".
export default function RecipeVideo({ url, title }) {
  const video = getVideoEmbed(url);

  if (!video) {
    return (
      <div className="rounded-2xl border border-dashed border-pochi-border bg-white p-8 text-center">
        <Video className="w-10 h-10 text-pochi-orange mx-auto mb-3" />
        <p className="font-semibold text-pochi-dark">Video próximamente</p>
        <p className="text-sm text-pochi-gray mt-1">Estamos grabando el paso a paso de esta receta.</p>
      </div>
    );
  }

  if (!video.embedUrl) {
    return (
      <a
        href={video.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-3 rounded-2xl bg-pochi-blue text-white p-10 hover:bg-pochi-dark transition-colors"
      >
        <PlayCircle className="w-10 h-10 text-pochi-orange" />
        <span className="font-semibold">Ver el video de la receta</span>
        <ExternalLink className="w-4 h-4" />
      </a>
    );
  }

  return (
    <div className="space-y-3">
      <div
        className={`mx-auto overflow-hidden rounded-2xl bg-pochi-dark shadow-lg ${
          video.vertical ? 'max-w-sm aspect-9/16' : 'w-full aspect-video'
        }`}
      >
        <iframe
          src={video.embedUrl}
          title={`Video: ${title}`}
          className="w-full h-full"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
      <p className="text-center">
        <a
          href={video.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm font-semibold text-pochi-orange hover:text-pochi-orange-hover"
        >
          Ver en {video.provider}
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </p>
    </div>
  );
}
