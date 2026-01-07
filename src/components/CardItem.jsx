import { Eye } from 'lucide-react';
import { useTranslation } from '../contexts/LanguageContext';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export function CardItem({ card, onClick }) {
  const { t } = useTranslation();
  
  return (
    <div 
      onClick={onClick}
      className="group cursor-pointer"
    >
      {/* Card Image Container */}
      <div className={cn(
        "relative overflow-hidden rounded-xl border-2 transition-all duration-300",
        "border-transparent hover:border-primary/60",
        "shadow-lg hover:shadow-xl hover:shadow-primary/10",
        "card-hover"
      )}>
        <img
          src={card.imageUrl}
          alt={card.name}
          className="w-full h-auto block transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        
        {/* Shine effect */}
        <div className="absolute inset-0 card-shine pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
        
        {/* Quantity Badge */}
        {(card.quantity || 1) > 1 && (
          <Badge 
            className="absolute top-2 right-2 bg-primary text-primary-foreground shadow-lg"
          >
            ×{card.quantity}
          </Badge>
        )}

        {/* Hover Overlay */}
        <div className={cn(
          "absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent",
          "opacity-0 group-hover:opacity-100 transition-all duration-300",
          "flex items-end justify-center pb-4"
        )}>
          <div className="flex items-center gap-2 px-4 py-2 bg-primary/90 rounded-full text-primary-foreground text-sm font-medium shadow-lg transform translate-y-2 group-hover:translate-y-0 transition-transform">
            <Eye className="w-4 h-4" />
            {t('viewDetails')}
          </div>
        </div>
      </div>

      {/* Edition Label */}
      <div className="mt-3 text-center space-y-0.5">
        <p className="text-primary font-semibold text-sm truncate">{card.setCode}</p>
        <p className="text-muted-foreground text-xs truncate">{card.edition}</p>
      </div>
    </div>
  );
}
