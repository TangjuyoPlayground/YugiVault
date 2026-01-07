import { useState } from 'react';
import { createPortal } from 'react-dom';
import { getCardPrice } from '../services/ygoprodeck';
import { Card3D } from './Card3D';
import { useTranslation } from '../contexts/LanguageContext';

export function CardModal({ 
  card, 
  onClose, 
  onUpdateQuantity, 
  onUpdatePrice, 
  onRemove,
}) {
  const { t, language } = useTranslation();
  const [isRefreshing, setIsRefreshing] = useState(false);

  if (!card) return null;

  const handleRefreshPrice = async () => {
    setIsRefreshing(true);
    try {
      const prices = await getCardPrice(card.id);
      if (prices) {
        onUpdatePrice(card.id, card.setCode, prices);
      }
    } catch (error) {
      console.error('Error refreshing price:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const formatDate = (isoString) => {
    if (!isoString) return t('never');
    const date = new Date(isoString);
    const locale = language === 'fr' ? 'fr-FR' : language === 'de' ? 'de-DE' : language === 'es' ? 'es-ES' : language === 'it' ? 'it-IT' : 'en-US';
    return date.toLocaleDateString(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const totalValue = (parseFloat(card.prices?.cardmarket || 0) * (card.quantity || 1)).toFixed(2);

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleRemove = () => {
    onRemove(card.id, card.setCode);
    onClose();
  };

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
              
              {/* Quantity Badge */}
              <div className="absolute top-3 right-3 z-10 bg-[#d4af37] text-[#0d0d1a] px-4 py-2 rounded-full font-bold text-lg shadow-lg">
                ×{card.quantity || 1}
              </div>
              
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
                  {card.setCode}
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

            {/* Description */}
            <div className="bg-[#0d0d1a]/60 rounded-xl p-4 border border-[#4a1a7a]/30">
              <h3 className="text-sm text-gray-400 mb-2">{t('description')}</h3>
              <p className="text-gray-200 leading-relaxed">{card.description}</p>
            </div>

            {/* Price Section */}
            <div className="bg-[#0d0d1a]/60 rounded-xl p-4 border border-[#d4af37]/30">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-[#d4af37]">{t('price')}</h3>
                <button
                  onClick={handleRefreshPrice}
                  disabled={isRefreshing}
                  className="px-4 py-2 bg-[#4a1a7a]/50 hover:bg-[#4a1a7a] text-white rounded-lg text-sm font-medium transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  <svg 
                    className={`w-4 h-4 ${isRefreshing ? 'spinner' : ''}`} 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  {isRefreshing ? t('refreshing') : t('refresh')}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-gray-400 text-sm">{t('unitPrice')}</span>
                  <p className="text-2xl font-bold text-[#d4af37]">{card.prices?.cardmarket || '0'}€</p>
                </div>
                <div>
                  <span className="text-gray-400 text-sm">{t('totalValue')}</span>
                  <p className="text-2xl font-bold text-green-400">{totalValue}€</p>
                </div>
              </div>

              <p className="text-xs text-gray-500 mt-3">
                {t('updatedAt')}: {formatDate(card.priceLastUpdated)}
              </p>
            </div>

            {/* Quantity Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <div className="flex items-center justify-center gap-3 bg-[#0d0d1a]/60 rounded-xl p-3 border border-[#4a1a7a]/30">
                <span className="text-gray-400 text-sm">{t('quantity')}:</span>
                <button
                  onClick={() => onUpdateQuantity(card.id, card.setCode, (card.quantity || 1) - 1)}
                  className="w-10 h-10 flex items-center justify-center bg-red-500/20 hover:bg-red-500/40 text-red-400 rounded-lg transition-all"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                  </svg>
                </button>
                <span className="w-12 text-center text-white font-bold text-xl">{card.quantity || 1}</span>
                <button
                  onClick={() => onUpdateQuantity(card.id, card.setCode, (card.quantity || 1) + 1)}
                  className="w-10 h-10 flex items-center justify-center bg-green-500/20 hover:bg-green-500/40 text-green-400 rounded-lg transition-all"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </button>
              </div>

              <button
                onClick={handleRemove}
                className="flex-1 sm:flex-none px-6 py-3 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-xl font-medium transition-all flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                {t('delete')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
