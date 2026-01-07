import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Target, Plus, Trash2, Layers, Wallet, TrendingUp, ChevronRight } from 'lucide-react';
import { useTranslation } from '../contexts/LanguageContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

const COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308', 
  '#84cc16', '#22c55e', '#10b981', '#14b8a6',
  '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1',
  '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
];

const ICONS = ['🎯', '⭐', '💎', '🔥', '👑', '🌟', '💫', '🏆', '🎴', '🐉'];

export function TargetCollectionsPage({
  targetCollections,
  onCreateTargetCollection,
  onDeleteTargetCollection,
  getTargetCollectionStats,
  onViewCollection,
}) {
  const { t } = useTranslation();
  const [showCreateModal, setShowCreateModal] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gradient-gold flex items-center gap-3">
            <Target className="w-8 h-8 text-primary" />
            {t('targetCollections')}
          </h1>
          <p className="text-muted-foreground mt-1">{t('targetCollectionsDesc')}</p>
        </div>
        
        <Button variant="yugi" onClick={() => setShowCreateModal(true)} className="gap-2">
          <Plus className="w-5 h-5" />
          {t('newTargetCollection')}
        </Button>
      </div>

      {/* Collections Grid */}
      {targetCollections.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {targetCollections.map((collection) => {
            const stats = getTargetCollectionStats(collection.id);
            const progressPercent = stats.total > 0 ? (stats.owned / stats.total) * 100 : 0;
            
            return (
              <Card 
                key={collection.id}
                className="group cursor-pointer hover:shadow-lg hover:border-primary/50 transition-all"
                onClick={() => onViewCollection(collection.id)}
              >
                <CardContent className="p-5 space-y-4">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                        style={{ backgroundColor: `${collection.color}20` }}
                      >
                        {collection.icon}
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg text-foreground group-hover:text-primary transition-colors">
                          {collection.name}
                        </h3>
                        {collection.description && (
                          <p className="text-sm text-muted-foreground line-clamp-1">
                            {collection.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="text-destructive hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(t('deleteTargetCollectionConfirm'))) {
                            onDeleteTargetCollection(collection.id);
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                      <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{t('completion')}</span>
                      <span className="font-medium">
                        <span className="text-green-500">{stats.owned}</span>
                        <span className="text-muted-foreground"> / {stats.total}</span>
                      </span>
                    </div>
                    <Progress value={progressPercent} className="h-2" />
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Wallet className="w-4 h-4 text-green-500" />
                      <span className="text-muted-foreground">{t('owned')}:</span>
                      <span className="font-medium text-green-500">{stats.ownedValue}€</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <TrendingUp className="w-4 h-4 text-primary" />
                      <span className="text-muted-foreground">{t('total')}:</span>
                      <span className="font-medium text-primary">{stats.estimatedValue}€</span>
                    </div>
                  </div>

                  {/* Missing count */}
                  {stats.missing > 0 && (
                    <Badge variant="outline" className="text-amber-500 border-amber-500/50">
                      {stats.missing} {t('missing')}
                    </Badge>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16">
          <Target className="w-20 h-20 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-xl font-medium text-muted-foreground mb-2">{t('noTargetCollections')}</h3>
          <p className="text-muted-foreground/70 mb-6">{t('createTargetCollectionHint')}</p>
          <Button variant="yugi" onClick={() => setShowCreateModal(true)} className="gap-2">
            <Plus className="w-5 h-5" />
            {t('newTargetCollection')}
          </Button>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <CreateTargetCollectionModal
          onClose={() => setShowCreateModal(false)}
          onCreate={onCreateTargetCollection}
        />
      )}
    </div>
  );
}

function CreateTargetCollectionModal({ onClose, onCreate }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [icon, setIcon] = useState(ICONS[0]);

  const handleCreate = async () => {
    if (!name.trim()) return;
    
    try {
      await onCreate({ name: name.trim(), description: description.trim(), color, icon });
      onClose();
    } catch (error) {
      console.error('Error creating collection:', error);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl animate-scaleIn">
        <div className="p-6 space-y-6">
          <h2 className="text-2xl font-bold text-foreground">{t('newTargetCollection')}</h2>
          
          {/* Name */}
          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">{t('name')}</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('targetCollectionNamePlaceholder')}
              autoFocus
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">Description</label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('targetCollectionDescPlaceholder')}
            />
          </div>

          {/* Icon */}
          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">{t('icon')}</label>
            <div className="flex flex-wrap gap-2">
              {ICONS.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIcon(i)}
                  className={`w-10 h-10 rounded-lg text-xl flex items-center justify-center transition-all ${
                    icon === i 
                      ? 'bg-primary ring-2 ring-primary ring-offset-2 ring-offset-background' 
                      : 'bg-muted hover:bg-muted/80'
                  }`}
                >
                  {i}
                </button>
              ))}
            </div>
          </div>

          {/* Color */}
          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">{t('color')}</label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full transition-all hover:scale-110 ${
                    color === c ? 'ring-2 ring-offset-2 ring-offset-background ring-white' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={onClose} className="flex-1">
              {t('cancel')}
            </Button>
            <Button variant="yugi" onClick={handleCreate} disabled={!name.trim()} className="flex-1">
              {t('create')}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

