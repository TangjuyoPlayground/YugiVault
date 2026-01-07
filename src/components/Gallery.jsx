import { useState, useMemo } from 'react';
import { Search, ArrowUpDown, Package, Wallet } from 'lucide-react';
import { CardItem } from './CardItem';
import { CardModal } from './CardModal';
import { useTranslation } from '../contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function Gallery({ 
  collection, 
  onUpdateQuantity, 
  onUpdatePrice, 
  onRemove, 
  totalValue,
}) {
  const { t } = useTranslation();
  const [searchFilter, setSearchFilter] = useState('');
  const [sortBy, setSortBy] = useState('addedAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [selectedCard, setSelectedCard] = useState(null);

  const filteredAndSortedCollection = useMemo(() => {
    let filtered = collection;

    // Apply search filter
    if (searchFilter.trim()) {
      const query = searchFilter.toLowerCase();
      filtered = filtered.filter(card =>
        card.name.toLowerCase().includes(query) ||
        card.setCode?.toLowerCase().includes(query) ||
        card.edition?.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    return [...filtered].sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'price':
          comparison = parseFloat(a.prices?.cardmarket || 0) - parseFloat(b.prices?.cardmarket || 0);
          break;
        case 'quantity':
          comparison = (a.quantity || 1) - (b.quantity || 1);
          break;
        case 'addedAt':
        default:
          comparison = new Date(a.addedAt || 0) - new Date(b.addedAt || 0);
          break;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [collection, searchFilter, sortBy, sortOrder]);

  const toggleSortOrder = () => {
    setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
  };

  const uniqueCards = filteredAndSortedCollection.length;
  const totalCopies = filteredAndSortedCollection.reduce((sum, card) => sum + (card.quantity || 1), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Package className="w-6 h-6 text-primary" />
            {t('myCollection')}
          </h2>
          <p className="text-muted-foreground mt-1">
            {uniqueCards} {t('uniqueCards')} • {totalCopies} {t('totalCopies')}
          </p>
        </div>
        
        <Badge variant="outline" className="px-4 py-2 text-lg gap-2">
          <Wallet className="w-5 h-5 text-green-500" />
          <span className="text-muted-foreground">{t('estimatedValue')}:</span>
          <span className="text-green-500 font-bold">{totalValue.toFixed(2)}€</span>
        </Badge>
      </div>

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

            {/* Sort */}
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="addedAt">{t('sortByDate')}</SelectItem>
                <SelectItem value="name">{t('sortByName')}</SelectItem>
                <SelectItem value="price">{t('sortByPrice')}</SelectItem>
                <SelectItem value="quantity">{t('sortByQuantity')}</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline" size="icon" onClick={toggleSortOrder}>
              <ArrowUpDown className={`w-4 h-4 transition-transform ${sortOrder === 'desc' ? 'rotate-180' : ''}`} />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Cards Grid */}
      {filteredAndSortedCollection.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filteredAndSortedCollection.map((card) => (
            <CardItem
              key={`${card.id}-${card.setCode}`}
              card={card}
              onClick={() => setSelectedCard(card)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <Package className="w-20 h-20 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-xl font-medium text-muted-foreground mb-2">
            {collection.length === 0 ? t('emptyCollection') : t('noResults')}
          </h3>
          <p className="text-muted-foreground/70">
            {collection.length === 0 ? t('addCardsHint') : t('tryOtherTerms')}
          </p>
        </div>
      )}

      {/* Card Modal */}
      {selectedCard && (
        <CardModal
          card={selectedCard}
          onClose={() => setSelectedCard(null)}
          onUpdateQuantity={onUpdateQuantity}
          onUpdatePrice={onUpdatePrice}
          onRemove={onRemove}
        />
      )}
    </div>
  );
}
