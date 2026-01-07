const API_BASE = 'https://db.ygoprodeck.com/api/v7';

/**
 * Language codes mapping for set codes
 * French (FR), German (DE), Italian (IT), Spanish (SP), Portuguese (PT)
 * All converted to English (EN) for API search, then back for display
 */
const LANGUAGE_CODES = ['FR', 'DE', 'IT', 'SP', 'PT', 'EN'];

/**
 * Convert a regional set code to English for API search
 * e.g., "MP24-FR027" -> "MP24-EN027"
 * @param {string} setCode - Original set code
 * @returns {string} English set code
 */
function toEnglishSetCode(setCode) {
  const pattern = /^([A-Z0-9]+)-([A-Z]{2})(\d+)$/i;
  const match = setCode.match(pattern);
  
  if (match) {
    const [, prefix, lang, number] = match;
    if (LANGUAGE_CODES.includes(lang.toUpperCase()) && lang.toUpperCase() !== 'EN') {
      return `${prefix}-EN${number}`;
    }
  }
  return setCode;
}

/**
 * Convert an English set code to a regional language
 * e.g., "MP24-EN027" + "FR" -> "MP24-FR027"
 * @param {string} setCode - English set code
 * @param {string} targetLang - Target language code (FR, DE, etc.)
 * @returns {string} Regional set code
 */
function toRegionalSetCode(setCode, targetLang) {
  const pattern = /^([A-Z0-9]+)-EN(\d+)$/i;
  const match = setCode.match(pattern);
  
  if (match && targetLang && targetLang.toUpperCase() !== 'EN') {
    const [, prefix, number] = match;
    return `${prefix}-${targetLang.toUpperCase()}${number}`;
  }
  return setCode;
}

/**
 * Extract language code from a set code
 * e.g., "MP24-FR027" -> "FR"
 * @param {string} setCode - Set code
 * @returns {string|null} Language code or null
 */
function extractLanguageFromSetCode(setCode) {
  const pattern = /^[A-Z0-9]+-([A-Z]{2})\d+$/i;
  const match = setCode.match(pattern);
  return match ? match[1].toUpperCase() : null;
}

/**
 * Search for cards by name (fuzzy) - returns multiple results
 * @param {string} query - Card name to search
 * @param {number} limit - Maximum number of results (default 10)
 * @returns {Promise<Array>} Array of card results
 */
export async function searchCards(query, limit = 10) {
  try {
    const searchQuery = query.trim();
    if (!searchQuery) return [];

    // Fuzzy search by name
    const response = await fetch(`${API_BASE}/cardinfo.php?fname=${encodeURIComponent(searchQuery)}&language=fr&num=${limit}&offset=0`);
    
    if (!response.ok) {
      if (response.status === 400) return []; // No results
      throw new Error('API request failed');
    }
    
    const data = await response.json();
    if (!data.data) return [];

    // Format each card with all its sets
    return data.data.map(card => {
      const allSets = (card.card_sets || []).map(set => ({
        ...set,
        set_price: set.set_price || '0',
        set_code_fr: toRegionalSetCode(set.set_code, 'FR'),
        set_code_de: toRegionalSetCode(set.set_code, 'DE'),
        set_code_it: toRegionalSetCode(set.set_code, 'IT'),
        set_code_sp: toRegionalSetCode(set.set_code, 'SP'),
      }));

      return {
        id: card.id,
        name: card.name,
        description: card.desc,
        type: card.type,
        race: card.race,
        attribute: card.attribute,
        atk: card.atk,
        def: card.def,
        level: card.level,
        imageUrl: card.card_images?.[0]?.image_url || '',
        imageUrlSmall: card.card_images?.[0]?.image_url_small || '',
        allSets,
        prices: {
          cardmarket: card.card_prices?.[0]?.cardmarket_price || '0',
          tcgplayer: card.card_prices?.[0]?.tcgplayer_price || '0',
          ebay: card.card_prices?.[0]?.ebay_price || '0',
          amazon: card.card_prices?.[0]?.amazon_price || '0',
        },
      };
    });
  } catch (error) {
    console.error('Error searching cards:', error);
    return [];
  }
}

/**
 * Search for a card by name or set code
 * Supports French set codes (e.g., "MP24-FR027")
 * @param {string} query - Card name or set code
 * @returns {Promise<Object|null>} Card data or null if not found
 */
export async function searchCard(query) {
  try {
    const originalQuery = query.trim();
    let searchQuery = originalQuery;
    let originalLanguage = null;
    
    // Check if query is a regional set code and convert to English for search
    const setCodePattern = /^[A-Z0-9]+-[A-Z]{2}\d+$/i;
    if (setCodePattern.test(originalQuery)) {
      originalLanguage = extractLanguageFromSetCode(originalQuery);
      searchQuery = toEnglishSetCode(originalQuery);
    }

    // First try to search by exact name (with French language for display)
    let response = await fetch(`${API_BASE}/cardinfo.php?name=${encodeURIComponent(searchQuery)}&language=fr`);
    
    if (response.ok) {
      const data = await response.json();
      if (data.data && data.data.length > 0) {
        return formatCardData(data.data[0], originalQuery, null, originalLanguage);
      }
    }

    // If not found, try fuzzy search by name
    response = await fetch(`${API_BASE}/cardinfo.php?fname=${encodeURIComponent(searchQuery)}&language=fr`);
    
    if (response.ok) {
      const data = await response.json();
      if (data.data && data.data.length > 0) {
        // Check if query matches a set code in any card's card_sets
        for (const card of data.data) {
          if (card.card_sets) {
            const matchingSet = card.card_sets.find(set => 
              set.set_code.toLowerCase() === searchQuery.toLowerCase()
            );
            if (matchingSet) {
              return formatCardData(card, originalQuery, matchingSet, originalLanguage);
            }
          }
        }
        // Return first match if no set code match
        return formatCardData(data.data[0], originalQuery, null, originalLanguage);
      }
    }

    // Try searching by set code pattern
    if (setCodePattern.test(searchQuery)) {
      // Use cardset parameter for more efficient search
      response = await fetch(`${API_BASE}/cardinfo.php?language=fr`);
      if (response.ok) {
        const data = await response.json();
        for (const card of data.data) {
          if (card.card_sets) {
            const matchingSet = card.card_sets.find(set => 
              set.set_code.toLowerCase() === searchQuery.toLowerCase()
            );
            if (matchingSet) {
              return formatCardData(card, originalQuery, matchingSet, originalLanguage);
            }
          }
        }
      }
    }

    return null;
  } catch (error) {
    console.error('Error searching card:', error);
    throw error;
  }
}

/**
 * Get card price by card ID
 * @param {number} cardId - YGOProDeck card ID
 * @returns {Promise<Object>} Price data
 */
export async function getCardPrice(cardId) {
  try {
    const response = await fetch(`${API_BASE}/cardinfo.php?id=${cardId}`);
    if (response.ok) {
      const data = await response.json();
      if (data.data && data.data.length > 0) {
        const card = data.data[0];
        return {
          cardmarket: card.card_prices?.[0]?.cardmarket_price || '0',
          tcgplayer: card.card_prices?.[0]?.tcgplayer_price || '0',
          ebay: card.card_prices?.[0]?.ebay_price || '0',
          amazon: card.card_prices?.[0]?.amazon_price || '0',
        };
      }
    }
    return null;
  } catch (error) {
    console.error('Error fetching price:', error);
    throw error;
  }
}

/**
 * Advanced search for cards with filters
 * Used for creating target collections
 * @param {Object} filters - Search filters
 * @returns {Promise<Array>} Array of card data
 */
export async function advancedSearch(filters = {}) {
  try {
    const params = new URLSearchParams();
    
    // Add language for French descriptions
    params.append('language', 'fr');
    
    // Card name (fuzzy)
    if (filters.name) {
      params.append('fname', filters.name);
    }
    
    // Card type (Monster, Spell, Trap, etc.)
    if (filters.type) {
      params.append('type', filters.type);
    }
    
    // Attribute (DARK, LIGHT, WATER, etc.)
    if (filters.attribute) {
      params.append('attribute', filters.attribute);
    }
    
    // Race/Type (Dragon, Spellcaster, etc.)
    if (filters.race) {
      params.append('race', filters.race);
    }
    
    // Archetype
    if (filters.archetype) {
      params.append('archetype', filters.archetype);
    }
    
    // Card set name
    if (filters.cardset) {
      params.append('cardset', filters.cardset);
    }
    
    // Specific set code
    if (filters.setcode) {
      params.append('setcode', filters.setcode);
    }
    
    // Level/Rank
    if (filters.level) {
      params.append('level', filters.level);
    }
    
    // ATK
    if (filters.atk) {
      params.append('atk', filters.atk);
    }
    
    // DEF
    if (filters.def) {
      params.append('def', filters.def);
    }
    
    // Link value
    if (filters.link) {
      params.append('link', filters.link);
    }
    
    // Limit results
    if (filters.num) {
      params.append('num', filters.num);
    }
    
    // Offset for pagination
    if (filters.offset) {
      params.append('offset', filters.offset);
    }

    const response = await fetch(`${API_BASE}/cardinfo.php?${params.toString()}`);
    
    if (!response.ok) {
      if (response.status === 400) {
        return []; // No results
      }
      throw new Error('API request failed');
    }
    
    const data = await response.json();
    
    if (!data.data) return [];
    
    // Format each card
    return data.data.map(card => formatCardDataSimple(card));
  } catch (error) {
    console.error('Error in advanced search:', error);
    return [];
  }
}

/**
 * Search cards by rarity
 * Note: YGOProDeck doesn't have a direct rarity filter,
 * so we fetch cards and filter by set rarity
 * @param {string} rarity - Rarity string to search for (e.g., "Quarter Century Secret Rare")
 * @param {string} cardset - Optional card set to limit search
 * @returns {Promise<Array>} Array of cards with matching rarity
 */
export async function searchByRarity(rarity, cardset = null) {
  try {
    const params = new URLSearchParams();
    params.append('language', 'fr');
    
    if (cardset) {
      params.append('cardset', cardset);
    }
    
    const response = await fetch(`${API_BASE}/cardinfo.php?${params.toString()}`);
    
    if (!response.ok) {
      return [];
    }
    
    const data = await response.json();
    
    if (!data.data) return [];
    
    // Filter cards that have the specified rarity in any of their sets
    const results = [];
    const seenCards = new Set();
    
    for (const card of data.data) {
      if (!card.card_sets) continue;
      
      for (const set of card.card_sets) {
        const setRarity = set.set_rarity?.toLowerCase() || '';
        const searchRarity = rarity.toLowerCase();
        
        if (setRarity.includes(searchRarity)) {
          const key = `${card.id}-${set.set_code}`;
          if (!seenCards.has(key)) {
            seenCards.add(key);
            results.push({
              ...formatCardDataSimple(card),
              setCode: set.set_code,
              setName: set.set_name,
              rarity: set.set_rarity,
            });
          }
        }
      }
    }
    
    return results;
  } catch (error) {
    console.error('Error searching by rarity:', error);
    return [];
  }
}

/**
 * Get all available archetypes
 * @returns {Promise<Array>} Array of archetype names
 */
export async function getArchetypes() {
  try {
    const response = await fetch(`${API_BASE}/archetypes.php`);
    if (response.ok) {
      const data = await response.json();
      return data.map(a => a.archetype_name).sort();
    }
    return [];
  } catch (error) {
    console.error('Error fetching archetypes:', error);
    return [];
  }
}

/**
 * Get all available card sets
 * @returns {Promise<Array>} Array of card set info
 */
export async function getCardSets() {
  try {
    const response = await fetch(`${API_BASE}/cardsets.php`);
    if (response.ok) {
      const data = await response.json();
      return data.sort((a, b) => a.set_name.localeCompare(b.set_name));
    }
    return [];
  } catch (error) {
    console.error('Error fetching card sets:', error);
    return [];
  }
}

/**
 * Search cards in a specific card set
 * @param {string} setName - Card set name
 * @returns {Promise<Array>} Array of cards in the set
 */
export async function searchByCardSet(setName) {
  try {
    const params = new URLSearchParams();
    params.append('language', 'fr');
    params.append('cardset', setName);
    
    const response = await fetch(`${API_BASE}/cardinfo.php?${params.toString()}`);
    
    if (!response.ok) {
      return [];
    }
    
    const data = await response.json();
    
    if (!data.data) return [];
    
    // Get all cards with their specific set info
    const results = [];
    const seenCards = new Set();
    
    for (const card of data.data) {
      if (!card.card_sets) continue;
      
      for (const set of card.card_sets) {
        if (set.set_name.toLowerCase() === setName.toLowerCase()) {
          const key = `${card.id}-${set.set_code}`;
          if (!seenCards.has(key)) {
            seenCards.add(key);
            results.push({
              ...formatCardDataSimple(card),
              setCode: set.set_code,
              setName: set.set_name,
              rarity: set.set_rarity,
            });
          }
        }
      }
    }
    
    return results;
  } catch (error) {
    console.error('Error searching by card set:', error);
    return [];
  }
}

/**
 * Simple card data formatter for search results
 * @param {Object} card - Raw card data from API
 * @returns {Object} Simplified card data
 */
function formatCardDataSimple(card) {
  return {
    id: card.id,
    name: card.name,
    description: card.desc,
    type: card.type,
    race: card.race,
    attribute: card.attribute,
    atk: card.atk,
    def: card.def,
    level: card.level,
    imageUrl: card.card_images?.[0]?.image_url || '',
    imageUrlSmall: card.card_images?.[0]?.image_url_small || '',
    allSets: card.card_sets || [],
  };
}

/**
 * Format card data from API response
 * @param {Object} card - Raw card data from API
 * @param {string} query - Original search query
 * @param {Object} specificSet - Specific set data if matched by set code
 * @param {string} originalLanguage - Original language code from query (FR, DE, etc.)
 * @returns {Object} Formatted card data
 */
function formatCardData(card, query, specificSet = null, originalLanguage = null) {
  // Determine which set/edition to use
  let edition = null;
  let setCode = null;
  let rarity = null;
  let imageUrl = card.card_images?.[0]?.image_url || '';

  if (specificSet) {
    edition = specificSet.set_name;
    setCode = specificSet.set_code;
    rarity = specificSet.set_rarity;
  } else if (card.card_sets && card.card_sets.length > 0) {
    // Try to find a matching set by the query (convert to EN for comparison)
    const searchCode = toEnglishSetCode(query);
    const matchingSet = card.card_sets.find(set => 
      set.set_code.toLowerCase().includes(searchCode.toLowerCase()) ||
      set.set_name.toLowerCase().includes(query.toLowerCase())
    );
    if (matchingSet) {
      edition = matchingSet.set_name;
      setCode = matchingSet.set_code;
      rarity = matchingSet.set_rarity;
    } else {
      // Default to first set
      edition = card.card_sets[0].set_name;
      setCode = card.card_sets[0].set_code;
      rarity = card.card_sets[0].set_rarity;
    }
  }

  // If original query was in a regional language, convert the set code back
  let displaySetCode = setCode;
  if (originalLanguage && originalLanguage !== 'EN' && setCode) {
    displaySetCode = toRegionalSetCode(setCode, originalLanguage);
  }

  // Process all sets to include regional variants
  const allSets = (card.card_sets || []).map(set => ({
    ...set,
    // Keep original EN code but add display codes for common languages
    set_code_fr: toRegionalSetCode(set.set_code, 'FR'),
    set_code_de: toRegionalSetCode(set.set_code, 'DE'),
    set_code_it: toRegionalSetCode(set.set_code, 'IT'),
    set_code_sp: toRegionalSetCode(set.set_code, 'SP'),
  }));

  return {
    id: card.id,
    name: card.name,
    description: card.desc,
    type: card.type,
    race: card.race,
    attribute: card.attribute,
    atk: card.atk,
    def: card.def,
    level: card.level,
    edition: edition,
    setCode: displaySetCode,
    setCodeEN: setCode, // Keep English code for API calls
    rarity: rarity,
    language: originalLanguage || 'EN',
    imageUrl: imageUrl,
    imageUrlSmall: card.card_images?.[0]?.image_url_small || imageUrl,
    allSets: allSets,
    prices: {
      cardmarket: card.card_prices?.[0]?.cardmarket_price || '0',
      tcgplayer: card.card_prices?.[0]?.tcgplayer_price || '0',
      ebay: card.card_prices?.[0]?.ebay_price || '0',
      amazon: card.card_prices?.[0]?.amazon_price || '0',
    },
    priceLastUpdated: new Date().toISOString(),
  };
}
