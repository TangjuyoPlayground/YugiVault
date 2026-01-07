import { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Search, ArrowLeft, Plus, ArrowUpDown, Package, Wallet, CheckCircle, XCircle } from 'lucide-react';
import { useTranslation } from '../contexts/LanguageContext';
import { Card3D } from '../components/Card3D';
import { TargetCollectionSearch } from '../components/TargetCollectionSearch';
import { getCardPrice } from '../services/ygoprodeck';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function TargetCollectionDetailPage({
  collection,
  stats = {},
  onAddCards,
  onRemoveCard,
  onBack,
}) {
  const { t } = useTranslation();
  const [searchFilter, setSearchFilter] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'owned', 'missing'
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [selectedCard, setSelectedCard] = useState(null);
  const [showAddCards, setShowAddCards] = useState(false);

  // Safely get cards array - must be before useMemo
  const cards = collection?.cards || [];
  
  const safeStats = {
    total: stats.total || 0,
    owned: stats.owned || 0,
    missing: stats.missing || 0,
    completion: stats.completion || 0,
    ownedValue: stats.ownedValue || '0.00',
    estimatedValue: stats.estimatedValue || '0.00',
  };

  const progressPercent = safeStats.total > 0 ? (safeStats.owned / safeStats.total) * 100 : 0;

  const filteredAndSortedCards = useMemo(() => {
    let filtered = cards;

    // Filter by ownership status
    if (filterStatus === 'owned') {
      filtered = filtered.filter(card => card.owned);
    } else if (filterStatus === 'missing') {
      filtered = filtered.filter(card => !card.owned);
    }

    // Apply search filter
    if (searchFilter.trim()) {
      const query = searchFilter.toLowerCase();
      filtered = filtered.filter(card =>
        card.name?.toLowerCase().includes(query) ||
        card.setCode?.toLowerCase().includes(query) ||
        card.rarity?.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    return [...filtered].sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'name':
          comparison = (a.name || '').localeCompare(b.name || '');
          break;
        case 'rarity':
          comparison = (a.rarity || '').localeCompare(b.rarity || '');
          break;
        case 'setCode':
          comparison = (a.setCode || '').localeCompare(b.setCode || '');
          break;
        case 'owned':
          comparison = (a.owned ? 1 : 0) - (b.owned ? 1 : 0);
          break;
        default:
          comparison = 0;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [cards, filterStatus, searchFilter, sortBy, sortOrder]);

  // Early return after hooks
  if (!collection) return null;

  const toggleSortOrder = () => {
    setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
  };

  const uniqueCards = filteredAndSortedCards.length;

  return (
    <div className="space-y-6">
      {/* Header with back button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={onBack} className="gap-2">
            <ArrowLeft className="w-5 h-5" />
            {t('back')}
          </Button>
          <div className="flex items-center gap-3">
            <div 
              className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
              style={{ backgroundColor: `${collection.color}20` }}
            >
              {collection.icon}
            </div>
            <div>
              <h1 className="text-2xl font-bold" style={{ color: collection.color }}>
                {collection.name}
              </h1>
              {collection.description && (
                <p className="text-sm text-muted-foreground">{collection.description}</p>
              )}
            </div>
          </div>
        </div>
        
        <Button variant="yugi" onClick={() => setShowAddCards(true)} className="gap-2">
          <Plus className="w-5 h-5" />
          {t('addCards')}
        </Button>
      </div>

      {/* Stats Card */}
      <Card className="border-primary/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            {t('completion')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div>
                <p className="text-3xl font-bold" style={{ color: collection.color }}>
                  {safeStats.owned}/{safeStats.total}
                </p>
                <p className="text-sm text-muted-foreground">{t('cards')}</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-green-500">{safeStats.ownedValue}€</p>
                <p className="text-sm text-muted-foreground">{t('ownedValue')}</p>
              </div>
              {safeStats.missing > 0 && (
                <div>
                  <p className="text-3xl font-bold text-amber-500">{safeStats.missing}</p>
                  <p className="text-sm text-muted-foreground">{t('missing')}</p>
                </div>
              )}
            </div>
            <div className="text-right">
              <p className="text-4xl font-bold" style={{ color: collection.color }}>
                {safeStats.completion}%
              </p>
            </div>
          </div>
          <Progress value={progressPercent} className="h-3" />
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder={t('filterByName')}
                className="pl-10"
              />
            </div>

            {/* Status Filter */}
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('all')}</SelectItem>
                <SelectItem value="owned">{t('owned')}</SelectItem>
                <SelectItem value="missing">{t('missing')}</SelectItem>
              </SelectContent>
            </Select>

            {/* Sort */}
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">{t('sortByName')}</SelectItem>
                <SelectItem value="rarity">Rareté</SelectItem>
                <SelectItem value="setCode">Set Code</SelectItem>
                <SelectItem value="owned">{t('owned')}</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline" size="icon" onClick={toggleSortOrder}>
              <ArrowUpDown className={`w-4 h-4 transition-transform ${sortOrder === 'desc' ? 'rotate-180' : ''}`} />
            </Button>
          </div>

          {/* Results count */}
          <div className="mt-3 text-sm text-muted-foreground">
            {uniqueCards} / {cards.length} {t('cardsDisplayed')}
          </div>
        </CardContent>
      </Card>

      {/* Cards Grid */}
      {filteredAndSortedCards.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filteredAndSortedCards.map((card) => (
            <TargetCardItem
              key={`${card.id}-${card.setCode}`}
              card={card}
              collectionColor={collection.color}
              onClick={() => setSelectedCard(card)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <Package className="w-20 h-20 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-xl font-medium text-muted-foreground mb-2">
            {cards.length === 0 ? t('emptyTargetCollection') : t('noResults')}
          </h3>
          <p className="text-muted-foreground/70 mb-6">
            {cards.length === 0 ? t('addCardsToTargetHint') : t('tryOtherTerms')}
          </p>
          {cards.length === 0 && (
            <Button variant="yugi" onClick={() => setShowAddCards(true)} className="gap-2">
              <Plus className="w-5 h-5" />
              {t('addCards')}
            </Button>
          )}
        </div>
      )}

      {/* Card Detail Modal */}
      {selectedCard && (
        <TargetCardDetailModal
          card={selectedCard}
          collectionColor={collection.color}
          onClose={() => setSelectedCard(null)}
          onRemove={() => {
            onRemoveCard(collection.id, selectedCard.id, selectedCard.setCode);
            setSelectedCard(null);
          }}
        />
      )}

      {/* Add Cards Modal */}
      {showAddCards && (
        <TargetCollectionSearch
          onAddCards={(cards) => {
            onAddCards(collection.id, cards);
            setShowAddCards(false);
          }}
          onClose={() => setShowAddCards(false)}
        />
      )}
    </div>
  );
}

function TargetCardItem({ card, collectionColor, onClick }) {
  return (
    <div 
      className="group relative cursor-pointer"
      onClick={onClick}
    >
      <div
        className={`relative overflow-hidden rounded-xl border-2 transition-all duration-300 hover:scale-105 ${
          card.owned
            ? 'border-green-500/60 hover:border-green-400 shadow-lg shadow-green-500/10'
            : 'border-transparent grayscale opacity-70 hover:opacity-90 hover:border-amber-500/40'
        }`}
      >
        <img
          src={card.imageUrlSmall || card.imageUrl}
          alt={card.name}
          className="w-full h-auto block"
          loading="lazy"
        />

        {/* Owned badge */}
        {card.owned && (
          <div className="absolute top-2 right-2 bg-green-500 text-white p-1.5 rounded-full">
            <CheckCircle className="w-4 h-4" />
          </div>
        )}

        {/* Missing badge */}
        {!card.owned && (
          <div className="absolute top-2 right-2 bg-amber-500/90 text-white p-1.5 rounded-full">
            <XCircle className="w-4 h-4" />
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-end p-3">
          <p className="text-white text-sm font-medium text-center line-clamp-2">{card.name}</p>
          {card.rarity && (
            <p className="text-xs text-gray-300 mt-1">{card.rarity}</p>
          )}
        </div>
      </div>

      {/* Set code */}
      <div className="mt-2 text-center">
        <p className="text-xs truncate" style={{ color: collectionColor }}>{card.setCode}</p>
      </div>
    </div>
  );
}

function TargetCardDetailModal({ card, collectionColor, onClose, onRemove }) {
  const { t } = useTranslation();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [prices, setPrices] = useState(card.prices || null);

  const handleRefreshPrice = async () => {
    setIsRefreshing(true);
    try {
      const fetchedPrices = await getCardPrice(card.id);
      if (fetchedPrices) {
        setPrices(fetchedPrices);
      }
    } catch (error) {
      console.error('Error refreshing price:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-card border border-border rounded-2xl shadow-2xl animate-scaleIn">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 bg-background/50 hover:bg-background/70 rounded-full transition-all"
        >
          <XCircle className="w-6 h-6" />
        </button>

        <div className="flex flex-col lg:flex-row gap-8 p-6 lg:p-8">
          {/* Card Image */}
          <div className="flex-shrink-0 flex justify-center lg:justify-start">
            <div className="relative">
              <Card3D card={card} className="w-64 lg:w-80" />
              
              {/* Ownership Badge */}
              <div className={`absolute top-3 right-3 z-10 px-4 py-2 rounded-full font-bold shadow-lg ${
                card.owned ? 'bg-green-500 text-white' : 'bg-amber-500 text-white'
              }`}>
                {card.owned ? (
                  <span className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5" />
                    {card.ownedQuantity > 1 && `×${card.ownedQuantity}`}
                  </span>
                ) : (
                  t('missing')
                )}
              </div>
            </div>
          </div>

          {/* Card Details */}
          <div className="flex-1 space-y-6">
            {/* Header */}
            <div>
              <h2 className="text-3xl font-bold text-foreground mb-2">{card.name}</h2>
              <div className="flex flex-wrap items-center gap-3">
                <Badge style={{ backgroundColor: `${collectionColor}20`, color: collectionColor }}>
                  {card.setCode}
                </Badge>
                {card.setName && (
                  <span className="text-muted-foreground text-sm">{card.setName}</span>
                )}
              </div>
              {card.rarity && (
                <Badge variant="gold" className="mt-3">
                  ✦ {card.rarity}
                </Badge>
              )}
            </div>

            {/* Ownership Info */}
            <Card className={card.owned ? 'border-green-500/30 bg-green-500/5' : 'border-amber-500/30 bg-amber-500/5'}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  {card.owned ? (
                    <>
                      <CheckCircle className="w-8 h-8 text-green-500" />
                      <div>
                        <p className="font-semibold text-green-500">{t('cardOwned')}</p>
                        <p className="text-sm text-muted-foreground">
                          {t('youOwn')} {card.ownedQuantity || 1} {t('copies')}
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-8 h-8 text-amber-500" />
                      <div>
                        <p className="font-semibold text-amber-500">{t('cardMissing')}</p>
                        <p className="text-sm text-muted-foreground">{t('notInCollection')}</p>
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Description */}
            {card.description && (
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-2">{t('description')}</h3>
                <p className="text-foreground text-sm leading-relaxed">{card.description}</p>
              </div>
            )}

            {/* Price */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">{t('price')}</h3>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleRefreshPrice}
                    disabled={isRefreshing}
                  >
                    {isRefreshing ? t('refreshing') : t('refresh')}
                  </Button>
                </div>
                {prices?.cardmarket ? (
                  <p className="text-2xl font-bold text-primary">{prices.cardmarket}€</p>
                ) : (
                  <p className="text-muted-foreground text-sm">{t('clickRefreshToLoadPrice')}</p>
                )}
              </CardContent>
            </Card>

            {/* Remove Button */}
            <Button
              variant="destructive"
              onClick={onRemove}
              className="w-full"
            >
              {t('removeFromTarget')}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

