import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '../contexts/LanguageContext';
import {
  advancedSearch,
  searchByRarity,
  searchByCardSet,
  getCardSets,
  getArchetypes,
} from '../services/ygoprodeck';

const SEARCH_MODES = [
  { id: 'rarity', icon: '💎' },
  { id: 'cardset', icon: '📚' },
  { id: 'archetype', icon: '🐉' },
  { id: 'advanced', icon: '🔍' },
];

const COMMON_RARITIES = [
  'Quarter Century Secret Rare',
  'Starlight Rare',
  'Ghost Rare',
  'Collector\'s Rare',
  'Prismatic Secret Rare',
  'Ultimate Rare',
  'Secret Rare',
  'Ultra Rare',
  'Super Rare',
];

export function TargetCollectionSearch({ onAddCards, onClose }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState('rarity');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState([]);
  const [selectedCards, setSelectedCards] = useState([]);

  // Search inputs
  const [rarityInput, setRarityInput] = useState('');
  const [cardSetInput, setCardSetInput] = useState('');
  const [archetypeInput, setArchetypeInput] = useState('');

  // Autocomplete data
  const [cardSets, setCardSets] = useState([]);
  const [archetypes, setArchetypes] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Load card sets and archetypes on mount
  useEffect(() => {
    const loadData = async () => {
      const [sets, archs] = await Promise.all([
        getCardSets(),
        getArchetypes(),
      ]);
      setCardSets(sets);
      setArchetypes(archs);
    };
    loadData();
  }, []);

  const handleSearch = async () => {
    setIsSearching(true);
    setResults([]);

    try {
      let searchResults = [];

      switch (mode) {
        case 'rarity':
          if (rarityInput.trim()) {
            searchResults = await searchByRarity(rarityInput.trim());
          }
          break;

        case 'cardset':
          if (cardSetInput.trim()) {
            searchResults = await searchByCardSet(cardSetInput.trim());
          }
          break;

        case 'archetype':
          if (archetypeInput.trim()) {
            searchResults = await advancedSearch({ archetype: archetypeInput.trim() });
            // Add set info for each card
            searchResults = searchResults.flatMap(card => {
              if (card.allSets && card.allSets.length > 0) {
                // Take first set as default
                const set = card.allSets[0];
                return [{
                  ...card,
                  setCode: set.set_code,
                  setName: set.set_name,
                  rarity: set.set_rarity,
                }];
              }
              return [card];
            });
          }
          break;

        default:
          break;
      }

      setResults(searchResults);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const toggleCardSelection = (card) => {
    const key = `${card.id}-${card.setCode}`;
    setSelectedCards(prev => {
      const exists = prev.find(c => `${c.id}-${c.setCode}` === key);
      if (exists) {
        return prev.filter(c => `${c.id}-${c.setCode}` !== key);
      }
      return [...prev, card];
    });
  };

  const selectAll = () => {
    setSelectedCards([...results]);
  };

  const deselectAll = () => {
    setSelectedCards([]);
  };

  const handleAddSelected = () => {
    if (selectedCards.length > 0) {
      onAddCards(selectedCards);
    }
  };

  const filteredSuggestions = mode === 'cardset'
    ? cardSets.filter(s => s.set_name.toLowerCase().includes(cardSetInput.toLowerCase())).slice(0, 10)
    : mode === 'archetype'
    ? archetypes.filter(a => a.toLowerCase().includes(archetypeInput.toLowerCase())).slice(0, 10)
    : [];

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-gradient-to-br from-[#1a1a2e] to-[#16213e] rounded-2xl border border-[#d4af37]/40 shadow-2xl animate-scaleIn overflow-hidden">
        {/* Header */}
        <div className="flex-shrink-0 p-4 border-b border-[#4a1a7a]/30">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-[#d4af37]">{t('searchCardsToAdd')}</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-all"
            >
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Mode selector */}
          <div className="flex gap-2 mb-4">
            {SEARCH_MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  setMode(m.id);
                  setResults([]);
                  setSelectedCards([]);
                }}
                className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                  mode === m.id
                    ? 'bg-[#d4af37] text-[#0d0d1a]'
                    : 'bg-[#0d0d1a] text-gray-400 hover:text-white'
                }`}
              >
                <span>{m.icon}</span>
                {t(`searchMode_${m.id}`)}
              </button>
            ))}
          </div>

          {/* Search input based on mode */}
          <div className="flex gap-2">
            {mode === 'rarity' && (
              <div className="flex-1 relative">
                <select
                  value={rarityInput}
                  onChange={(e) => setRarityInput(e.target.value)}
                  className="w-full px-4 py-3 bg-[#0d0d1a] border border-[#4a1a7a]/50 rounded-xl text-white focus:border-[#d4af37] transition-all"
                >
                  <option value="">{t('selectRarity')}</option>
                  {COMMON_RARITIES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            )}

            {mode === 'cardset' && (
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={cardSetInput}
                  onChange={(e) => {
                    setCardSetInput(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder={t('enterCardSetName')}
                  className="w-full px-4 py-3 bg-[#0d0d1a] border border-[#4a1a7a]/50 rounded-xl text-white placeholder-gray-500 focus:border-[#d4af37] transition-all"
                />
                {showSuggestions && filteredSuggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-[#1a1a2e] border border-[#4a1a7a]/50 rounded-xl overflow-hidden z-10 max-h-48 overflow-y-auto">
                    {filteredSuggestions.map((s) => (
                      <button
                        key={s.set_code}
                        onClick={() => {
                          setCardSetInput(s.set_name);
                          setShowSuggestions(false);
                        }}
                        className="w-full px-4 py-2 text-left text-white hover:bg-[#4a1a7a]/30 transition-all"
                      >
                        {s.set_name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {mode === 'archetype' && (
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={archetypeInput}
                  onChange={(e) => {
                    setArchetypeInput(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder={t('enterArchetype')}
                  className="w-full px-4 py-3 bg-[#0d0d1a] border border-[#4a1a7a]/50 rounded-xl text-white placeholder-gray-500 focus:border-[#d4af37] transition-all"
                />
                {showSuggestions && filteredSuggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-[#1a1a2e] border border-[#4a1a7a]/50 rounded-xl overflow-hidden z-10 max-h-48 overflow-y-auto">
                    {filteredSuggestions.map((a) => (
                      <button
                        key={a}
                        onClick={() => {
                          setArchetypeInput(a);
                          setShowSuggestions(false);
                        }}
                        className="w-full px-4 py-2 text-left text-white hover:bg-[#4a1a7a]/30 transition-all"
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {mode === 'advanced' && (
              <div className="flex-1">
                <p className="text-gray-400 py-3">{t('advancedSearchComingSoon')}</p>
              </div>
            )}

            <button
              onClick={handleSearch}
              disabled={isSearching}
              className="px-6 py-3 btn-yugi rounded-xl text-[#0d0d1a] font-bold disabled:opacity-50 flex items-center gap-2"
            >
              {isSearching ? (
                <>
                  <svg className="w-5 h-5 spinner" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {t('searching')}
                </>
              ) : (
                t('search')
              )}
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-4">
          {results.length === 0 ? (
            <div className="text-center py-16 text-gray-500">
              {isSearching ? t('searching') : t('searchToFindCards')}
            </div>
          ) : (
            <>
              {/* Selection controls */}
              <div className="flex items-center justify-between mb-4">
                <p className="text-gray-400">
                  {results.length} {t('cardsFound')} • {selectedCards.length} {t('selected')}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={selectAll}
                    className="px-3 py-1 text-sm text-[#d4af37] hover:bg-[#d4af37]/10 rounded-lg transition-all"
                  >
                    {t('selectAll')}
                  </button>
                  <button
                    onClick={deselectAll}
                    className="px-3 py-1 text-sm text-gray-400 hover:bg-white/10 rounded-lg transition-all"
                  >
                    {t('deselectAll')}
                  </button>
                </div>
              </div>

              {/* Cards grid */}
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                {results.map((card) => {
                  const key = `${card.id}-${card.setCode}`;
                  const isSelected = selectedCards.some(c => `${c.id}-${c.setCode}` === key);

                  return (
                    <div
                      key={key}
                      onClick={() => toggleCardSelection(card)}
                      className={`cursor-pointer group relative rounded-lg overflow-hidden border-2 transition-all ${
                        isSelected
                          ? 'border-green-500 ring-2 ring-green-500/50'
                          : 'border-transparent hover:border-[#d4af37]/50'
                      }`}
                    >
                      <img
                        src={card.imageUrlSmall || card.imageUrl}
                        alt={card.name}
                        className="w-full h-auto"
                      />
                      {isSelected && (
                        <div className="absolute top-1 right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <p className="text-white text-xs font-medium truncate">{card.name}</p>
                        <p className="text-gray-400 text-xs truncate">{card.rarity}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 p-4 border-t border-[#4a1a7a]/30 flex justify-between items-center">
          <button
            onClick={onClose}
            className="px-6 py-3 bg-gray-600 hover:bg-gray-500 text-white rounded-xl font-semibold transition-all"
          >
            {t('cancel')}
          </button>
          <button
            onClick={handleAddSelected}
            disabled={selectedCards.length === 0}
            className="px-6 py-3 bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white rounded-xl font-bold transition-all flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {t('addSelected')} ({selectedCards.length})
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}


