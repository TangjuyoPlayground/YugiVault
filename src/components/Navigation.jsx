import { Library, Search, Target } from 'lucide-react';
import { useTranslation } from '../contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const PAGES = [
  { id: 'collection', icon: Library, labelKey: 'myCollection' },
  { id: 'search', icon: Search, labelKey: 'search' },
  { id: 'targets', icon: Target, labelKey: 'targetCollections' },
];

export function Navigation({ currentPage, onNavigate }) {
  const { t } = useTranslation();

  return (
    <nav className="flex items-center gap-1 bg-background/30 backdrop-blur-sm rounded-xl p-1 border border-border/50">
      {PAGES.map((page) => {
        const Icon = page.icon;
        const isActive = currentPage === page.id || (page.id === 'targets' && currentPage === 'targetDetail');
        
        return (
          <Button
            key={page.id}
            variant="ghost"
            onClick={() => onNavigate(page.id)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 h-auto transition-all duration-200",
              isActive 
                ? "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground shadow-lg" 
                : "hover:bg-accent"
            )}
          >
            <Icon className="w-4 h-4" />
            <span className="hidden sm:inline font-medium">{t(page.labelKey)}</span>
          </Button>
        );
      })}
    </nav>
  );
}
