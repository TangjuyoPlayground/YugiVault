import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

/**
 * Custom hook to manage the card collection with Supabase persistence
 * @param {string} profileId - Current profile ID for data isolation
 */
export function useCollection(profileId) {
  const [collection, setCollection] = useState([]);
  const [subCollections, setSubCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load collection and subcollections from Supabase on mount or profile change
  useEffect(() => {
    if (!profileId) {
      setCollection([]);
      setSubCollections([]);
      setIsLoading(false);
      return;
    }

    const loadData = async () => {
      setIsLoading(true);
      try {
        // Load collections
        const { data: collectionsData, error: collectionsError } = await supabase
          .from('collections')
          .select('*')
          .eq('profile_id', profileId)
          .order('added_at', { ascending: false });

        if (collectionsError) throw collectionsError;

        // Load sub_collections
        const { data: subCollectionsData, error: subError } = await supabase
          .from('sub_collections')
          .select('*')
          .eq('profile_id', profileId)
          .order('created_at', { ascending: true });

        if (subError) throw subError;

        // Load card-subcollection relationships
        const collectionIds = (collectionsData || []).map(c => c.id);
        let relationships = [];
        
        if (collectionIds.length > 0) {
          const { data: relData, error: relError } = await supabase
            .from('collection_sub_collections')
            .select('*')
            .in('collection_id', collectionIds);

          if (relError) throw relError;
          relationships = relData || [];
        }

        // Map Supabase data to app format
        const mappedCollection = (collectionsData || []).map(c => ({
          id: c.card_id,
          dbId: c.id, // Supabase UUID
          name: c.card_name,
          description: c.card_description,
          type: c.card_type,
          attribute: c.card_attribute,
          race: c.card_race,
          atk: c.card_atk,
          def: c.card_def,
          level: c.card_level,
          imageUrl: c.image_url,
          imageUrlSmall: c.image_url_small,
          setCode: c.set_code,
          setCodeEN: c.set_code_en,
          edition: c.edition,
          rarity: c.rarity,
          language: c.language,
          quantity: c.quantity,
          prices: { cardmarket: c.price_cardmarket?.toString() || '0' },
          priceLastUpdated: c.price_last_updated,
          addedAt: c.added_at,
          subCollectionIds: relationships
            .filter(r => r.collection_id === c.id)
            .map(r => r.sub_collection_id),
        }));

        const mappedSubCollections = (subCollectionsData || []).map(sc => ({
          id: sc.id,
          name: sc.name,
          color: sc.color,
          icon: sc.icon,
          createdAt: sc.created_at,
        }));

        setCollection(mappedCollection);
        setSubCollections(mappedSubCollections);
      } catch (error) {
        console.error('Error loading collection:', error);
        setCollection([]);
        setSubCollections([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [profileId]);

  /**
   * Add a card to the collection
   * @param {Object} card - Card data to add
   */
  const addCard = useCallback(async (card) => {
    if (!profileId) return;

    try {
      // Check if card with same ID and setCode already exists
      const existingCard = collection.find(
        c => c.id === card.id && c.setCode === card.setCode
      );

      if (existingCard) {
        // Increment quantity
        await updateQuantity(card.id, card.setCode, (existingCard.quantity || 1) + 1);
      } else {
        // Add new card
        const { data, error } = await supabase
          .from('collections')
          .insert({
            profile_id: profileId,
            card_id: card.id,
            card_name: card.name,
            card_description: card.description,
            card_type: card.type,
            card_attribute: card.attribute,
            card_race: card.race,
            card_atk: card.atk,
            card_def: card.def,
            card_level: card.level,
            image_url: card.imageUrl,
            image_url_small: card.imageUrlSmall,
            set_code: card.setCode,
            set_code_en: card.setCodeEN,
            edition: card.edition,
            rarity: card.rarity,
            language: card.language || 'FR',
            quantity: 1,
            price_cardmarket: parseFloat(card.prices?.cardmarket || 0),
            price_last_updated: new Date().toISOString(),
          })
          .select()
          .single();

        if (error) throw error;

        const newCard = {
          id: data.card_id,
          dbId: data.id,
          name: data.card_name,
          description: data.card_description,
          type: data.card_type,
          attribute: data.card_attribute,
          race: data.card_race,
          atk: data.card_atk,
          def: data.card_def,
          level: data.card_level,
          imageUrl: data.image_url,
          imageUrlSmall: data.image_url_small,
          setCode: data.set_code,
          setCodeEN: data.set_code_en,
          edition: data.edition,
          rarity: data.rarity,
          language: data.language,
          quantity: data.quantity,
          prices: { cardmarket: data.price_cardmarket?.toString() || '0' },
          priceLastUpdated: data.price_last_updated,
          addedAt: data.added_at,
          subCollectionIds: [],
        };

        setCollection(prev => [newCard, ...prev]);
      }
    } catch (error) {
      console.error('Error adding card:', error);
    }
  }, [profileId, collection]);

  /**
   * Remove a card from the collection
   * @param {number} cardId - Card ID
   * @param {string} setCode - Set code
   */
  const removeCard = useCallback(async (cardId, setCode) => {
    if (!profileId) return;

    try {
      const card = collection.find(c => c.id === cardId && c.setCode === setCode);
      if (!card) return;

      const { error } = await supabase
        .from('collections')
        .delete()
        .eq('id', card.dbId);

      if (error) throw error;

      setCollection(prev => prev.filter(
        c => !(c.id === cardId && c.setCode === setCode)
      ));
    } catch (error) {
      console.error('Error removing card:', error);
    }
  }, [profileId, collection]);

  /**
   * Update card quantity
   * @param {number} cardId - Card ID
   * @param {string} setCode - Set code
   * @param {number} quantity - New quantity
   */
  const updateQuantity = useCallback(async (cardId, setCode, quantity) => {
    if (!profileId) return;

    if (quantity <= 0) {
      await removeCard(cardId, setCode);
      return;
    }

    try {
      const card = collection.find(c => c.id === cardId && c.setCode === setCode);
      if (!card) return;

      const { error } = await supabase
        .from('collections')
        .update({ quantity })
        .eq('id', card.dbId);

      if (error) throw error;

      setCollection(prev => prev.map(c => {
        if (c.id === cardId && c.setCode === setCode) {
          return { ...c, quantity };
        }
        return c;
      }));
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  }, [profileId, collection, removeCard]);

  /**
   * Update card price data
   * @param {number} cardId - Card ID
   * @param {string} setCode - Set code
   * @param {Object} prices - New price data
   */
  const updatePrice = useCallback(async (cardId, setCode, prices) => {
    if (!profileId) return;

    try {
      const card = collection.find(c => c.id === cardId && c.setCode === setCode);
      if (!card) return;

      const { error } = await supabase
        .from('collections')
        .update({
          price_cardmarket: parseFloat(prices.cardmarket || 0),
          price_last_updated: new Date().toISOString(),
        })
        .eq('id', card.dbId);

      if (error) throw error;

      setCollection(prev => prev.map(c => {
        if (c.id === cardId && c.setCode === setCode) {
          return {
            ...c,
            prices,
            priceLastUpdated: new Date().toISOString(),
          };
        }
        return c;
      }));
    } catch (error) {
      console.error('Error updating price:', error);
    }
  }, [profileId, collection]);

  /**
   * Get total collection value
   * @param {string} subCollectionId - Optional subcollection ID to filter
   */
  const getTotalValue = useCallback((subCollectionId = null) => {
    let cards = collection;
    if (subCollectionId) {
      cards = collection.filter(c => c.subCollectionIds?.includes(subCollectionId));
    }
    return cards.reduce((total, card) => {
      const price = parseFloat(card.prices?.cardmarket || 0);
      return total + (price * (card.quantity || 1));
    }, 0);
  }, [collection]);

  /**
   * Get total card count
   * @param {string} subCollectionId - Optional subcollection ID to filter
   */
  const getTotalCards = useCallback((subCollectionId = null) => {
    let cards = collection;
    if (subCollectionId) {
      cards = collection.filter(c => c.subCollectionIds?.includes(subCollectionId));
    }
    return cards.reduce((sum, card) => sum + (card.quantity || 1), 0);
  }, [collection]);

  // =====================
  // Subcollection Methods
  // =====================

  /**
   * Create a new subcollection
   * @param {string} name - Subcollection name
   * @param {string} color - Subcollection color (hex)
   * @param {string} icon - Subcollection icon emoji
   */
  const createSubCollection = useCallback(async (name, color = '#d4af37', icon = '📁') => {
    if (!profileId) return;

    try {
      const { data, error } = await supabase
        .from('sub_collections')
        .insert({
          profile_id: profileId,
          name,
          color,
          icon,
        })
        .select()
        .single();

      if (error) throw error;

      const newSubCollection = {
        id: data.id,
        name: data.name,
        color: data.color,
        icon: data.icon,
        createdAt: data.created_at,
      };

      setSubCollections(prev => [...prev, newSubCollection]);
      return newSubCollection.id;
    } catch (error) {
      console.error('Error creating subcollection:', error);
    }
  }, [profileId]);

  /**
   * Update a subcollection
   * @param {string} subCollectionId - Subcollection ID
   * @param {Object} updates - Fields to update
   */
  const updateSubCollection = useCallback(async (subCollectionId, updates) => {
    if (!profileId) return;

    try {
      const { error } = await supabase
        .from('sub_collections')
        .update(updates)
        .eq('id', subCollectionId);

      if (error) throw error;

      setSubCollections(prev => prev.map(sc => {
        if (sc.id === subCollectionId) {
          return { ...sc, ...updates };
        }
        return sc;
      }));
    } catch (error) {
      console.error('Error updating subcollection:', error);
    }
  }, [profileId]);

  /**
   * Delete a subcollection
   * @param {string} subCollectionId - Subcollection ID
   */
  const deleteSubCollection = useCallback(async (subCollectionId) => {
    if (!profileId) return;

    try {
      // Delete subcollection (cascade will delete relationships)
      const { error } = await supabase
        .from('sub_collections')
        .delete()
        .eq('id', subCollectionId);

      if (error) throw error;

      setSubCollections(prev => prev.filter(sc => sc.id !== subCollectionId));

      // Update local state to remove subcollection reference from cards
      setCollection(prev => prev.map(card => ({
        ...card,
        subCollectionIds: (card.subCollectionIds || []).filter(id => id !== subCollectionId),
      })));
    } catch (error) {
      console.error('Error deleting subcollection:', error);
    }
  }, [profileId]);

  /**
   * Add a card to a subcollection
   * @param {number} cardId - Card ID
   * @param {string} setCode - Set code
   * @param {string} subCollectionId - Subcollection ID
   */
  const addCardToSubCollection = useCallback(async (cardId, setCode, subCollectionId) => {
    if (!profileId) return;

    try {
      const card = collection.find(c => c.id === cardId && c.setCode === setCode);
      if (!card) return;

      // Check if already in subcollection
      if (card.subCollectionIds?.includes(subCollectionId)) return;

      const { error } = await supabase
        .from('collection_sub_collections')
        .insert({
          collection_id: card.dbId,
          sub_collection_id: subCollectionId,
        });

      if (error) throw error;

      setCollection(prev => prev.map(c => {
        if (c.id === cardId && c.setCode === setCode) {
          return {
            ...c,
            subCollectionIds: [...(c.subCollectionIds || []), subCollectionId],
          };
        }
        return c;
      }));
    } catch (error) {
      console.error('Error adding card to subcollection:', error);
    }
  }, [profileId, collection]);

  /**
   * Remove a card from a subcollection
   * @param {number} cardId - Card ID
   * @param {string} setCode - Set code
   * @param {string} subCollectionId - Subcollection ID
   */
  const removeCardFromSubCollection = useCallback(async (cardId, setCode, subCollectionId) => {
    if (!profileId) return;

    try {
      const card = collection.find(c => c.id === cardId && c.setCode === setCode);
      if (!card) return;

      const { error } = await supabase
        .from('collection_sub_collections')
        .delete()
        .eq('collection_id', card.dbId)
        .eq('sub_collection_id', subCollectionId);

      if (error) throw error;

      setCollection(prev => prev.map(c => {
        if (c.id === cardId && c.setCode === setCode) {
          return {
            ...c,
            subCollectionIds: (c.subCollectionIds || []).filter(id => id !== subCollectionId),
          };
        }
        return c;
      }));
    } catch (error) {
      console.error('Error removing card from subcollection:', error);
    }
  }, [profileId, collection]);

  /**
   * Get cards in a subcollection
   * @param {string} subCollectionId - Subcollection ID
   */
  const getCardsInSubCollection = useCallback((subCollectionId) => {
    return collection.filter(c => c.subCollectionIds?.includes(subCollectionId));
  }, [collection]);

  /**
   * Get subcollection stats
   * @param {string} subCollectionId - Subcollection ID
   */
  const getSubCollectionStats = useCallback((subCollectionId) => {
    const cards = getCardsInSubCollection(subCollectionId);
    const uniqueCards = cards.length;
    const totalCards = cards.reduce((sum, c) => sum + (c.quantity || 1), 0);
    const totalValue = cards.reduce((sum, c) => {
      const price = parseFloat(c.prices?.cardmarket || 0);
      return sum + (price * (c.quantity || 1));
    }, 0);

    return { 
      uniqueCards, 
      totalCards, 
      totalValue,
      // Aliases for compatibility
      count: uniqueCards,
      value: totalValue,
    };
  }, [getCardsInSubCollection]);

  return {
    collection,
    subCollections,
    isLoading,
    addCard,
    removeCard,
    updateQuantity,
    updatePrice,
    getTotalValue,
    getTotalCards,
    // Subcollection methods
    createSubCollection,
    updateSubCollection,
    deleteSubCollection,
    addCardToSubCollection,
    removeCardFromSubCollection,
    getCardsInSubCollection,
    getSubCollectionStats,
  };
}
