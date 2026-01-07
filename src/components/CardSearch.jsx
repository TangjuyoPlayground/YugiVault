import { useState } from 'react';
import { Search, Plus, Loader2 } from 'lucide-react';
import { searchCard } from '../services/ygoprodeck';
import { useTranslation } from '../contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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

export function CardSearch({ onAddCard }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState(null);
  const [error, setError] = useState('');
  const [selectedSet, setSelectedSet] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState('FR');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    setError('');
    setSearchResult(null);
    setSelectedSet(null);

    try {
      const result = await searchCard(query.trim());
      if (result) {
        setSearchResult(result);
        const defaultSetCode = getSetCodeForLanguage(result.allSets[0], selectedLanguage);
        setSelectedSet(defaultSetCode);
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

  const findSetByRegionalCode = (regionalCode) => {
    if (!searchResult) return null;
    
    let foundSet = searchResult.allSets.find(s => s.set_code === regionalCode);
    if (foundSet) return foundSet;
    
    for (const set of searchResult.allSets) {
      if (set.set_code_fr === regionalCode ||
          set.set_code_de === regionalCode ||
          set.set_code_it === regionalCode ||
          set.set_code_sp === regionalCode) {
        return set;
      }
    }
    return null;
  };

  const handleAdd = () => {
    if (searchResult) {
      const selectedSetData = findSetByRegionalCode(selectedSet);
      const cardToAdd = {
        ...searchResult,
        setCode: selectedSet,
        setCodeEN: selectedSetData?.set_code || searchResult.setCodeEN,
        edition: selectedSetData?.set_name || searchResult.edition,
        rarity: selectedSetData?.set_rarity || searchResult.rarity,
        language: selectedLanguage,
      };
      onAddCard(cardToAdd);
      setSearchResult(null);
      setQuery('');
      setSelectedSet(null);
    }
  };

  const handleLanguageChange = (newLang) => {
    setSelectedLanguage(newLang);
    if (searchResult && selectedSet) {
      const currentSet = findSetByRegionalCode(selectedSet);
      if (currentSet) {
        setSelectedSet(getSetCodeForLanguage(currentSet, newLang));
      }
    }
  };

  return (
    <Card className="border-primary/30 bg-gradient-to-br from-card to-background">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl text-primary flex items-center gap-2">
          <Search className="w-5 h-5" />
          {t('addCard')}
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
        <form onSubmit={handleSearch} className="space-y-3">
          <Input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('nameOrId').replace('{lang}', selectedLanguage)}
            className="bg-background/50"
          />
          <Button
            type="submit"
            variant="yugi"
            size="lg"
            disabled={isSearching || !query.trim()}
            className="w-full"
          >
            {isSearching ? (
              <>
                <Loader2 className="w-5 h-5 spinner" />
                {t('searching')}
              </>
            ) : (
              <>
                <Search className="w-5 h-5" />
                {t('search')}
              </>
            )}
          </Button>
        </form>

        {/* Error Message */}
        {error && (
          <div className="p-3 bg-destructive/20 border border-destructive/50 rounded-lg text-destructive text-sm animate-slideUp">
            {error}
          </div>
        )}

        {/* Search Result */}
        {searchResult && (
          <div className="mt-4 bg-background/50 rounded-xl p-4 border border-border space-y-4 animate-slideUp">
            {/* Card Image */}
            <div className="flex justify-center">
              <div className="relative group">
                <img
                  src={searchResult.imageUrl}
                  alt={searchResult.name}
                  className="max-w-[160px] w-full h-auto rounded-lg shadow-xl transition-transform group-hover:scale-105"
                />
                <div className="absolute inset-0 rounded-lg bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>

            {/* Card Info */}
            <div className="space-y-3 text-center">
              <h3 className="text-lg font-bold text-foreground">{searchResult.name}</h3>
              
              <p className="text-muted-foreground text-sm line-clamp-2">
                {searchResult.description}
              </p>

              {/* Edition Select */}
              {searchResult.allSets.length > 0 && (
                <div className="text-left space-y-1.5">
                  <label className="text-sm text-muted-foreground">
                    {t('edition')} ({selectedLanguage})
                  </label>
                  <Select value={selectedSet || ''} onValueChange={setSelectedSet}>
                    <SelectTrigger className="bg-background/50">
                      <SelectValue placeholder="Select edition" />
                    </SelectTrigger>
                    <SelectContent>
                      {searchResult.allSets.map((set) => {
                        const displayCode = getSetCodeForLanguage(set, selectedLanguage);
                        return (
                          <SelectItem key={set.set_code} value={displayCode}>
                            {set.set_name} ({displayCode})
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Rarity Badge */}
              {findSetByRegionalCode(selectedSet)?.set_rarity && (
                <div className="flex justify-center">
                  <Badge variant="gold" className="text-sm">
                    ✦ {findSetByRegionalCode(selectedSet)?.set_rarity}
                  </Badge>
                </div>
              )}

              {/* Price */}
              <div className="flex items-center justify-center gap-2 text-sm">
                <span className="text-muted-foreground">{t('priceCardmarket')}:</span>
                <span className="text-primary font-bold text-lg">{searchResult.prices.cardmarket}€</span>
              </div>

              {/* Add Button */}
              <Button
                onClick={handleAdd}
                variant="success"
                size="lg"
                className="w-full"
              >
                <Plus className="w-5 h-5" />
                {t('addToCollection')}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
