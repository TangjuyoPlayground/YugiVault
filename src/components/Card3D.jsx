import { useState, useRef } from 'react';

/**
 * Get rarity effect class based on card rarity
 * @param {string} rarity - Card rarity string from API
 * @returns {string} CSS class name for the rarity effect
 */
function getRarityEffect(rarity) {
  if (!rarity) return 'common';
  
  const rarityLower = rarity.toLowerCase();
  
  // Starlight Rare - most intense effect
  if (rarityLower.includes('starlight')) {
    return 'starlight';
  }
  
  // Ghost Rare - ethereal effect
  if (rarityLower.includes('ghost')) {
    return 'ghost';
  }
  
  // Quarter Century Secret Rare
  if (rarityLower.includes('quarter century')) {
    return 'quarter';
  }
  
  // Prismatic Secret Rare
  if (rarityLower.includes('prismatic')) {
    return 'prismatic';
  }
  
  // Secret Rare
  if (rarityLower.includes('secret')) {
    return 'secret';
  }
  
  // Ultimate Rare
  if (rarityLower.includes('ultimate')) {
    return 'ultimate';
  }
  
  // Collector's Rare
  if (rarityLower.includes('collector')) {
    return 'collector';
  }
  
  // Ultra Rare
  if (rarityLower.includes('ultra')) {
    return 'ultra';
  }
  
  // Super Rare
  if (rarityLower.includes('super')) {
    return 'super';
  }
  
  // Rare (but not common)
  if (rarityLower.includes('rare') && !rarityLower.includes('common')) {
    return 'rare';
  }
  
  return 'common';
}

export function Card3D({ card, className = '' }) {
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 50, y: 50 });
  const cardRef = useRef(null);

  const rarityEffect = getRarityEffect(card.rarity);
  const hasSpecialEffect = rarityEffect !== 'common';
  const hasSparkles = ['secret', 'starlight', 'ultimate', 'ghost', 'prismatic', 'quarter'].includes(rarityEffect);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;

    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    const mouseX = e.clientX - centerX;
    const mouseY = e.clientY - centerY;
    
    // Calculate rotation (max 20 degrees)
    const rotateY = (mouseX / (rect.width / 2)) * 20;
    const rotateX = -(mouseY / (rect.height / 2)) * 20;
    
    setRotation({ x: rotateX, y: rotateY });
    
    // Calculate mouse position as percentage (0-100%)
    const posX = ((e.clientX - rect.left) / rect.width) * 100;
    const posY = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePosition({ x: posX, y: posY });
  };

  const handleMouseEnter = () => {
    setIsHovering(true);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setRotation({ x: 0, y: 0 });
    setMousePosition({ x: 50, y: 50 });
  };

  return (
    <div
      ref={cardRef}
      className={`card-3d-container ${className}`}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className={`card-3d ${rarityEffect}`}
        style={{
          '--mouse-x': `${mousePosition.x}%`,
          '--mouse-y': `${mousePosition.y}%`,
          transform: isHovering 
            ? `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg) scale(1.05)`
            : 'rotateX(0deg) rotateY(0deg) scale(1)',
          transition: isHovering ? 'transform 0.1s ease-out' : 'transform 0.4s ease-out',
        }}
      >
        {/* Card Image */}
        <img
          src={card.imageUrl}
          alt={card.name}
          className="rounded-xl"
          draggable={false}
        />

        {/* Holographic overlay for special rarities */}
        {hasSpecialEffect && (
          <div 
            className={`card-holo-overlay ${rarityEffect}`}
            style={{
              '--mouse-x': `${mousePosition.x}%`,
              '--mouse-y': `${mousePosition.y}%`,
              opacity: isHovering ? 1 : 0.4,
            }}
          />
        )}

        {/* Sparkle effect for high-end rarities */}
        {hasSparkles && (
          <div 
            className="card-sparkle-overlay"
            style={{
              opacity: isHovering ? 1 : 0.3,
            }}
          />
        )}

        {/* Light reflection / glare following mouse */}
        <div 
          className="card-glare"
          style={{
            background: `radial-gradient(
              circle at ${mousePosition.x}% ${mousePosition.y}%, 
              rgba(255, 255, 255, ${isHovering ? 0.35 : 0}) 0%, 
              transparent 50%
            )`,
            transition: 'opacity 0.2s ease',
          }}
        />
      </div>
    </div>
  );
}
