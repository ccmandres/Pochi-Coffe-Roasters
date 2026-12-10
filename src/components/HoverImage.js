// Imagen de tarjeta: al pasar el mouse muestra la segunda imagen de la galería (si existe).
// Requiere que un contenedor ancestro tenga la clase `group`.
export default function HoverImage({ src, gallery = [], alt, className = '' }) {
  const second = gallery?.[0];
  if (!src) return null;
  return (
    <div className="relative w-full h-full">
      <img
        src={src}
        alt={alt}
        className={`w-full h-full object-cover group-hover:scale-105 transition-all duration-300 ${second ? 'group-hover:opacity-0' : ''} ${className}`}
      />
      {second && (
        <img
          src={second}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className={`absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300 ${className}`}
        />
      )}
    </div>
  );
}
