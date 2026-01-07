import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

/**
 * Custom hook to manage target collections (wishlists/goal collections)
 * @param {string} profileId - Current profile ID
 * @param {Array} ownedCollection - User's owned collection for comparison
 */
export function useTargetCollections(profileId, ownedCollection = []) {
  const [targetCollections, setTargetCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load target collections from Supabase
  useEffect(() => {
    if (!profileId) {
      setTargetCollections([]);
      setIsLoading(false);
      return;
    }

    const loadData = async () => {
      setIsLoading(true);
      try {
        // Load target collections
        const { data: collectionsData, error: collectionsError } = await supabase
          .from('target_collections')
          .select('*')
          .eq('profile_id', profileId)
          .order('created_at', { ascending: false });

        if (collectionsError) throw collectionsError;

        // Load cards for each collection
        const collectionsWithCards = await Promise.all(
          (collectionsData || []).map(async (tc) => {
            const { data: cardsData, error: cardsError } = await supabase
              .from('target_collection_cards')
              .select('*')
              .eq('target_collection_id', tc.id)
              .order('card_name', { ascending: true });

            if (cardsError) throw cardsError;

            const cards = (cardsData || []).map(c => ({
              id: c.card_id,
              dbId: c.id,
              name: c.card_name,
              description: c.card_description,
              type: c.card_type,
              imageUrl: c.image_url,
              imageUrlSmall: c.image_url_small,
              setCode: c.set_code,
              setName: c.set_name,
              rarity: c.rarity,
            }));

            return {
              id: tc.id,
              name: tc.name,
              description: tc.description,
              color: tc.color,
              icon: tc.icon,
              searchQuery: tc.search_query,
              createdAt: tc.created_at,
              cards,
            };
          })
        );

        setTargetCollections(collectionsWithCards);
      } catch (error) {
        console.error('Error loading target collections:', error);
        setTargetCollections([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [profileId]);

  /**
   * Create a new target collection
   * @param {Object} data - Collection data
   * @returns {Promise<string>} New collection ID
   */
  const createTargetCollection = useCallback(async (data) => {
    if (!profileId) return;

    try {
      const { data: newCollection, error } = await supabase
        .from('target_collections')
        .insert({
          profile_id: profileId,
          name: data.name,
          description: data.description || '',
          color: data.color || '#d4af37',
          icon: data.icon || '🎯',
          search_query: data.searchQuery || null,
        })
        .select()
        .single();

      if (error) throw error;

      const collection = {
        id: newCollection.id,
        name: newCollection.name,
        description: newCollection.description,
        color: newCollection.color,
        icon: newCollection.icon,
        searchQuery: newCollection.search_query,
        createdAt: newCollection.created_at,
        cards: [],
      };

      setTargetCollections(prev => [collection, ...prev]);
      return collection.id;
    } catch (error) {
      console.error('Error creating target collection:', error);
      throw error;
    }
  }, [profileId]);

  /**
   * Update a target collection
   * @param {string} collectionId - Collection ID
   * @param {Object} updates - Fields to update
   */
  const updateTargetCollection = useCallback(async (collectionId, updates) => {
    try {
      const supabaseUpdates = {};
      if (updates.name !== undefined) supabaseUpdates.name = updates.name;
      if (updates.description !== undefined) supabaseUpdates.description = updates.description;
      if (updates.color !== undefined) supabaseUpdates.color = updates.color;
      if (updates.icon !== undefined) supabaseUpdates.icon = updates.icon;

      const { error } = await supabase
        .from('target_collections')
        .update(supabaseUpdates)
        .eq('id', collectionId);

      if (error) throw error;

      setTargetCollections(prev => prev.map(tc => {
        if (tc.id === collectionId) {
          return { ...tc, ...updates };
        }
        return tc;
      }));
    } catch (error) {
      console.error('Error updating target collection:', error);
      throw error;
    }
  }, []);

  /**
   * Delete a target collection
   * @param {string} collectionId - Collection ID
   */
  const deleteTargetCollection = useCallback(async (collectionId) => {
    try {
      const { error } = await supabase
        .from('target_collections')
        .delete()
        .eq('id', collectionId);

      if (error) throw error;

      setTargetCollections(prev => prev.filter(tc => tc.id !== collectionId));
    } catch (error) {
      console.error('Error deleting target collection:', error);
      throw error;
    }
  }, []);

  /**
   * Add cards to a target collection
   * @param {string} collectionId - Collection ID
   * @param {Array} cards - Array of card data to add
   */
  const addCardsToTargetCollection = useCallback(async (collectionId, cards) => {
    if (!cards || cards.length === 0) return;

    try {
      const cardsToInsert = cards.map(card => ({
        target_collection_id: collectionId,
        card_id: card.id,
        card_name: card.name,
        card_description: card.description,
        card_type: card.type,
        image_url: card.imageUrl,
        image_url_small: card.imageUrlSmall,
        set_code: card.setCode,
        set_name: card.setName,
        rarity: card.rarity,
      }));

      const { data, error } = await supabase
        .from('target_collection_cards')
        .upsert(cardsToInsert, {
          onConflict: 'target_collection_id,card_id,set_code',
          ignoreDuplicates: true,
        })
        .select();

      if (error) throw error;

      // Update local state
      const newCards = (data || []).map(c => ({
        id: c.card_id,
        dbId: c.id,
        name: c.card_name,
        description: c.card_description,
        type: c.card_type,
        imageUrl: c.image_url,
        imageUrlSmall: c.image_url_small,
        setCode: c.set_code,
        setName: c.set_name,
        rarity: c.rarity,
      }));

      setTargetCollections(prev => prev.map(tc => {
        if (tc.id === collectionId) {
          const existingIds = new Set(tc.cards.map(c => `${c.id}-${c.setCode}`));
          const cardsToAdd = newCards.filter(c => !existingIds.has(`${c.id}-${c.setCode}`));
          return { ...tc, cards: [...tc.cards, ...cardsToAdd] };
        }
        return tc;
      }));

      return newCards.length;
    } catch (error) {
      console.error('Error adding cards to target collection:', error);
      throw error;
    }
  }, []);

  /**
   * Remove a card from a target collection
   * @param {string} collectionId - Collection ID
   * @param {number} cardId - Card ID
   * @param {string} setCode - Set code
   */
  const removeCardFromTargetCollection = useCallback(async (collectionId, cardId, setCode) => {
    try {
      const { error } = await supabase
        .from('target_collection_cards')
        .delete()
        .eq('target_collection_id', collectionId)
        .eq('card_id', cardId)
        .eq('set_code', setCode);

      if (error) throw error;

      setTargetCollections(prev => prev.map(tc => {
        if (tc.id === collectionId) {
          return {
            ...tc,
            cards: tc.cards.filter(c => !(c.id === cardId && c.setCode === setCode)),
          };
        }
        return tc;
      }));
    } catch (error) {
      console.error('Error removing card from target collection:', error);
      throw error;
    }
  }, []);

  /**
   * Normalize set code by removing language suffix for comparison
   * e.g., "MP24-FR001" -> "MP24-001", "RA02-EN001" -> "RA02-001"
   */
  const normalizeSetCode = useCallback((setCode) => {
    if (!setCode) return '';
    // Pattern: PREFIX-LANG### -> PREFIX-###
    const match = setCode.match(/^([A-Z0-9]+)-[A-Z]{2}(\d+)$/i);
    if (match) {
      return `${match[1]}-${match[2]}`;
    }
    return setCode;
  }, []);

  /**
   * Check if a card is owned in the user's collection
   * Checks by card ID first, then by normalized set code
   * @param {number} cardId - Card ID
   * @param {string} setCode - Set code (optional)
   * @returns {Object} Ownership info { owned: boolean, quantity: number, ownedSetCode: string }
   */
  const checkCardOwnership = useCallback((cardId, setCode = null) => {
    if (!ownedCollection || ownedCollection.length === 0) {
      return { owned: false, quantity: 0, ownedSetCode: null };
    }

    // First, check if any card with this ID exists in collection
    const cardsWithSameId = ownedCollection.filter(c => c.id === cardId);
    
    if (cardsWithSameId.length === 0) {
      return { owned: false, quantity: 0, ownedSetCode: null };
    }

    // If no specific setCode requested, return total quantity of all versions
    if (!setCode) {
      const totalQuantity = cardsWithSameId.reduce((sum, c) => sum + (c.quantity || 1), 0);
      return { owned: true, quantity: totalQuantity, ownedSetCode: cardsWithSameId[0].setCode };
    }

    // Check for exact setCode match first
    const exactMatch = cardsWithSameId.find(c => c.setCode === setCode);
    if (exactMatch) {
      return { owned: true, quantity: exactMatch.quantity || 1, ownedSetCode: exactMatch.setCode };
    }

    // Check for normalized setCode match (ignoring language: FR, EN, DE, etc.)
    const normalizedTarget = normalizeSetCode(setCode);
    const normalizedMatch = cardsWithSameId.find(c => normalizeSetCode(c.setCode) === normalizedTarget);
    if (normalizedMatch) {
      return { owned: true, quantity: normalizedMatch.quantity || 1, ownedSetCode: normalizedMatch.setCode };
    }

    // Card exists but different edition - still count as owned (same card ID)
    const totalQuantity = cardsWithSameId.reduce((sum, c) => sum + (c.quantity || 1), 0);
    return { owned: true, quantity: totalQuantity, ownedSetCode: cardsWithSameId[0].setCode };
  }, [ownedCollection, normalizeSetCode]);

  /**
   * Get stats for a target collection
   * @param {string} collectionId - Collection ID
   * @returns {Object} Stats { totalCards, ownedCards, completion, estimatedValue, ownedValue }
   */
  const getTargetCollectionStats = useCallback((collectionId) => {
    const collection = targetCollections.find(tc => tc.id === collectionId);
    if (!collection) {
      return { total: 0, totalCards: 0, owned: 0, ownedCards: 0, missing: 0, completion: 0, estimatedValue: '0.00', ownedValue: '0.00' };
    }

    const totalCards = collection.cards.length;
    let ownedCards = 0;
    let ownedValue = 0;

    for (const card of collection.cards) {
      const { owned } = checkCardOwnership(card.id, card.setCode);
      if (owned) {
        ownedCards++;
        // Find the owned card to get its price
        const ownedCard = ownedCollection.find(c => c.id === card.id);
        if (ownedCard?.prices?.cardmarket) {
          ownedValue += parseFloat(ownedCard.prices.cardmarket) * (ownedCard.quantity || 1);
        }
      }
    }

    const completion = totalCards > 0 ? Math.round((ownedCards / totalCards) * 100) : 0;

    // Estimate total value based on average price of owned cards
    let estimatedValue = 0;
    if (ownedCards > 0 && ownedValue > 0) {
      const avgPrice = ownedValue / ownedCards;
      estimatedValue = avgPrice * totalCards;
    }

    return { 
      total: totalCards,
      totalCards, 
      owned: ownedCards,
      ownedCards, 
      missing: totalCards - ownedCards,
      completion, 
      estimatedValue: estimatedValue.toFixed(2), 
      ownedValue: ownedValue.toFixed(2) 
    };
  }, [targetCollections, checkCardOwnership, ownedCollection]);

  /**
   * Get a single target collection with ownership info
   * @param {string} collectionId - Collection ID
   * @returns {Object|null} Collection with cards marked as owned/not owned
   */
  const getTargetCollectionWithOwnership = useCallback((collectionId) => {
    const collection = targetCollections.find(tc => tc.id === collectionId);
    if (!collection) return null;

    const cardsWithOwnership = collection.cards.map(card => {
      const ownership = checkCardOwnership(card.id, card.setCode);
      return {
        ...card,
        owned: ownership.owned,
        ownedQuantity: ownership.quantity,
        ownedSetCode: ownership.ownedSetCode, // The actual setCode user owns (may differ in language)
      };
    });

    return {
      ...collection,
      cards: cardsWithOwnership,
    };
  }, [targetCollections, checkCardOwnership]);

  return {
    targetCollections,
    isLoading,
    createTargetCollection,
    updateTargetCollection,
    deleteTargetCollection,
    addCardsToTargetCollection,
    removeCardFromTargetCollection,
    checkCardOwnership,
    getTargetCollectionStats,
    getTargetCollectionWithOwnership,
  };
}

