import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, Plus, Loader2, Sparkles } from 'lucide-react';
import { searchCards } from '../services/ygoprodeck';
import { useTranslation } from '../contexts/LanguageContext';
import { Card3D } from '../components/Card3D';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

const EDITION_LANGUAGES = [
  { code: 'FR', label: '🇫🇷 FR', fullLabel: 'Français' },
  { code: 'EN', label: '🇬🇧 EN', fullLabel: 'English' },
  { code: 'DE', label: '🇩🇪 DE', fullLabel: 'Deutsch' },
  { code: 'IT', label: '🇮🇹 IT', fullLabel: 'Italiano' },
  { code: 'SP', label: '🇪🇸 ES', fullLabel: 'Español' },
];

export function SearchPage({ onAddCard }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [error, setError] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('FR');
  const [selectedCard, setSelectedCard] = useState(null);
  const [selectedSet, setSelectedSet] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    setError('');
    setSearchResults([]);

    try {
      const results = await searchCards(query.trim(), 10);
      if (results.length > 0) {
        setSearchResults(results);
      } else {
        setError(t('cardNotFound'));
      }
    } catch {
      setError(t('searchError'));
    } finally {
      setIsSearching(false);
    }
  };

  const getSetCodeForLanguage = (set, lang) => {
    if (!set) return '';
    if (lang === 'EN') return set.set_code;
    const langKey = `set_code_${lang.toLowerCase()}`;
    return set[langKey] || set.set_code;
  };

  const findSetByRegionalCode = (card, regionalCode) => {
    if (!card) return null;
    
    let foundSet = card.allSets.find(s => s.set_code === regionalCode);
    if (foundSet) return foundSet;
    
    for (const set of card.allSets) {
      if (set.set_code_fr === regionalCode ||
          set.set_code_de === regionalCode ||
          set.set_code_it === regionalCode ||
          set.set_code_sp === regionalCode) {
        return set;
      }
    }
    return null;
  };

  const handleSelectCard = (card) => {
    setSelectedCard(card);
    if (card.allSets.length > 0) {
      const defaultSetCode = getSetCodeForLanguage(card.allSets[0], selectedLanguage);
      setSelectedSet(defaultSetCode);
    }
  };

  const handleCloseModal = () => {
    setSelectedCard(null);
    setSelectedSet(null);
  };

  const handleAdd = () => {
    if (selectedCard) {
      const selectedSetData = findSetByRegionalCode(selectedCard, selectedSet);
      const cardToAdd = {
        ...selectedCard,
        setCode: selectedSet,
        setCodeEN: selectedSetData?.set_code || selectedCard.allSets[0]?.set_code,
        edition: selectedSetData?.set_name || selectedCard.allSets[0]?.set_name,
        rarity: selectedSetData?.set_rarity || selectedCard.allSets[0]?.set_rarity,
        language: selectedLanguage,
        priceLastUpdated: new Date().toISOString(),
      };
      onAddCard(cardToAdd);
      handleCloseModal();
    }
  };

  const handleLanguageChange = (newLang) => {
    setSelectedLanguage(newLang);
    if (selectedCard && selectedSet) {
      const currentSet = findSetByRegionalCode(selectedCard, selectedSet);
      if (currentSet) {
        setSelectedSet(getSetCodeForLanguage(currentSet, newLang));
      }
    }
  };

  // Build card object with selected set info for Card3D
  const getCardWithSetInfo = () => {
    if (!selectedCard) return null;
    const setData = findSetByRegionalCode(selectedCard, selectedSet);
    return {
      ...selectedCard,
      setCode: selectedSet,
      rarity: setData?.set_rarity || selectedCard.allSets[0]?.set_rarity,
      edition: setData?.set_name || selectedCard.allSets[0]?.set_name,
    };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gradient-gold flex items-center justify-center gap-3">
          <Sparkles className="w-8 h-8 text-primary" />
          {t('searchCards')}
        </h1>
        <p className="text-muted-foreground">{t('searchCardsDesc')}</p>
      </div>

      {/* Search Section */}
      <Card className="border-primary/30 bg-gradient-to-br from-card to-background max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="text-xl text-primary flex items-center gap-2">
            <Search className="w-5 h-5" />
            {t('search')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Language Selector */}
          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">{t('editionLanguage')}</label>
            <div className="flex flex-wrap gap-1.5">
              {EDITION_LANGUAGES.map((lang) => (
                <Button
                  key={lang.code}
                  type="button"
                  variant={selectedLanguage === lang.code ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleLanguageChange(lang.code)}
                  className={cn(
                    "text-xs px-2.5",
                    selectedLanguage === lang.code && "bg-primary text-primary-foreground"
                  )}
                >
                  {lang.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <Input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('nameOrId').replace('{lang}', selectedLanguage)}
              className="bg-background/50 flex-1"
            />
            <Button
              type="submit"
              variant="yugi"
              disabled={isSearching || !query.trim()}
            >
              {isSearching ? (
                <Loader2 className="w-5 h-5 spinner" />
              ) : (
                <Search className="w-5 h-5" />
              )}
            </Button>
          </form>

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-destructive/20 border border-destructive/50 rounded-lg text-destructive text-sm animate-slideUp">
              {error}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results Grid */}
      {searchResults.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
            {t('searchResults')} 
            <Badge variant="secondary">{searchResults.length}</Badge>
          </h2>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {searchResults.map((card) => (
              <div
                key={card.id}
                onClick={() => handleSelectCard(card)}
                className="group cursor-pointer rounded-xl overflow-hidden border-2 border-transparent hover:border-primary/50 transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-primary/20"
              >
                <div className="relative aspect-[421/614] bg-muted">
                  <img
                    src={card.imageUrlSmall || card.imageUrl}
                    alt={card.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="absolute bottom-0 left-0 right-0 p-2">
                      <p className="text-white text-xs font-medium line-clamp-2">{card.name}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Card Detail Modal */}
      {selectedCard && (
        <SearchCardModal
          card={getCardWithSetInfo()}
          selectedSet={selectedSet}
          selectedLanguage={selectedLanguage}
          onSetChange={setSelectedSet}
          onLanguageChange={handleLanguageChange}
          onAdd={handleAdd}
          onClose={handleCloseModal}
          getSetCodeForLanguage={getSetCodeForLanguage}
          findSetByRegionalCode={findSetByRegionalCode}
          allSets={selectedCard.allSets}
        />
      )}
    </div>
  );
}

function SearchCardModal({
  card,
  selectedSet,
  selectedLanguage,
  onSetChange,
  onLanguageChange,
  onAdd,
  onClose,
  getSetCodeForLanguage,
  findSetByRegionalCode,
  allSets,
}) {
  const { t } = useTranslation();

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // Get the selected set data to display its price
  const currentSetData = findSetByRegionalCode(card, selectedSet);
  // set_price from API is often '0', so we use card_prices as primary source
  const setPrice = (currentSetData?.set_price && currentSetData.set_price !== '0') 
    ? currentSetData.set_price 
    : (card.prices?.cardmarket || '0');

  return createPortal(
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={handleBackdropClick}
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-[#1a1a2e] to-[#0d1f33] rounded-3xl border border-[#d4af37]/40 shadow-2xl animate-scaleIn">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 bg-black/50 hover:bg-black/70 rounded-full text-white transition-all"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="flex flex-col lg:flex-row gap-8 p-6 lg:p-8">
          {/* 3D Card with Rarity Effects */}
          <div className="flex-shrink-0 flex justify-center lg:justify-start">
            <div className="relative">
              <Card3D card={card} className="w-64 lg:w-80" />
              
              {/* Rarity indicator hint */}
              {card.rarity && (
                <div className="mt-4 text-center">
                  <span className="text-xs text-gray-500">{t('moveMouseHint')}</span>
                </div>
              )}
            </div>
          </div>

          {/* Card Details */}
          <div className="flex-1 space-y-6">
            {/* Header */}
            <div>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-2">{card.name}</h2>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="px-3 py-1 bg-[#d4af37]/20 text-[#d4af37] rounded-full font-semibold">
                  {selectedSet}
                </span>
                <span className="text-gray-400">{card.edition}</span>
              </div>
              {card.rarity && (
                <div className="mt-3">
                  <span className="px-3 py-1.5 bg-gradient-to-r from-[#d4af37]/30 to-[#f4d03f]/20 text-[#f4d03f] rounded-lg font-semibold text-sm border border-[#d4af37]/40">
                    ✦ {card.rarity}
                  </span>
                </div>
              )}
            </div>

            {/* Type Info */}
            {(card.type || card.attribute || card.race) && (
              <div className="flex flex-wrap gap-2">
                {card.type && (
                  <span className="px-3 py-1 bg-[#4a1a7a]/40 text-purple-300 rounded-lg text-sm">
                    {card.type}
                  </span>
                )}
                {card.attribute && (
                  <span className="px-3 py-1 bg-[#1a3a5c]/60 text-blue-300 rounded-lg text-sm">
                    {card.attribute}
                  </span>
                )}
                {card.race && (
                  <span className="px-3 py-1 bg-[#8b1538]/40 text-red-300 rounded-lg text-sm">
                    {card.race}
                  </span>
                )}
              </div>
            )}

            {/* Stats */}
            {(card.atk !== undefined || card.def !== undefined || card.level) && (
              <div className="flex flex-wrap gap-4 text-sm">
                {card.level && (
                  <div className="flex items-center gap-2">
                    <span className="text-yellow-400">★</span>
                    <span className="text-gray-300">{t('level')} {card.level}</span>
                  </div>
                )}
                {card.atk !== undefined && (
                  <div className="text-gray-300">
                    ATK: <span className="text-orange-400 font-bold">{card.atk}</span>
                  </div>
                )}
                {card.def !== undefined && (
                  <div className="text-gray-300">
                    DEF: <span className="text-blue-400 font-bold">{card.def}</span>
                  </div>
                )}
              </div>
            )}

            {/* Language Selector */}
            <div className="bg-[#0d0d1a]/60 rounded-xl p-4 border border-[#4a1a7a]/30">
              <h3 className="text-sm text-gray-400 mb-3">{t('editionLanguage')}</h3>
              <div className="flex flex-wrap gap-2">
                {EDITION_LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => onLanguageChange(lang.code)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                      selectedLanguage === lang.code 
                        ? "bg-[#d4af37] text-[#0d0d1a]" 
                        : "bg-[#0d0d1a] text-gray-400 hover:text-white border border-[#4a1a7a]/30"
                    )}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Edition Select */}
            {allSets.length > 0 && (
              <div className="bg-[#0d0d1a]/60 rounded-xl p-4 border border-[#4a1a7a]/30">
                <h3 className="text-sm text-gray-400 mb-3">{t('edition')} ({selectedLanguage})</h3>
                <Select value={selectedSet || ''} onValueChange={onSetChange}>
                  <SelectTrigger className="bg-[#0d0d1a] border-[#4a1a7a]/50 text-white">
                    <SelectValue placeholder="Select edition" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a2e] border-[#4a1a7a]/50">
                    <ScrollArea className="max-h-48">
                      {allSets.map((set) => {
                        const displayCode = getSetCodeForLanguage(set, selectedLanguage);
                        return (
                          <SelectItem 
                            key={set.set_code} 
                            value={displayCode}
                            className="text-white hover:bg-[#4a1a7a]/30"
                          >
                            {set.set_name} ({displayCode})
                          </SelectItem>
                        );
                      })}
                    </ScrollArea>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Description */}
            <div className="bg-[#0d0d1a]/60 rounded-xl p-4 border border-[#4a1a7a]/30">
              <h3 className="text-sm text-gray-400 mb-2">{t('description')}</h3>
              <p className="text-gray-200 leading-relaxed">{card.description}</p>
            </div>

            {/* Price Section */}
            <div className="bg-[#0d0d1a]/60 rounded-xl p-4 border border-[#d4af37]/30">
              <h3 className="text-lg font-semibold text-[#d4af37] mb-2">{t('price')}</h3>
              <div className="flex items-center gap-2">
                <span className="text-gray-400">{t('priceCardmarket')}:</span>
                <span className="text-2xl font-bold text-[#d4af37]">{setPrice}€</span>
              </div>
            </div>

            {/* Add Button */}
            <button
              onClick={onAdd}
              className="w-full py-4 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 text-white rounded-xl font-bold text-lg transition-all flex items-center justify-center gap-2 shadow-lg shadow-green-500/20"
            >
              <Plus className="w-6 h-6" />
              {t('addToCollection')}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
