import React, { useEffect, useMemo, useRef, useState } from 'react';

const FALLBACK_DRINKS = [
  { id: 'espresso', name: 'Classic Espresso', description: 'Rich and bold single shot of espresso.', price: 3.5, category: 'Coffee' },
  { id: 'latte', name: 'Velvet Latte', description: 'Smooth steamed milk with a double shot of espresso.', price: 4.5, category: 'Coffee' },
  { id: 'macchiato', name: 'Iced Caramel Macchiato', description: 'Espresso, milk, and artisan caramel over ice.', price: 5.5, category: 'Coffee' },
  { id: 'mocha', name: 'Hazelnut Mocha', description: 'Chocolate, espresso, and roasted hazelnut.', price: 4.75, category: 'Coffee' },
  { id: 'cold-brew', name: 'Cold Brew', description: 'Slow-steeped for a smooth, low-acid finish.', price: 4, category: 'Coffee' },
];

const getDrinkPoint = (item, index) => {
  const name = item.name.toLowerCase();
  if (name.includes('espresso')) return { x: 16, y: 22 };
  if (name.includes('cold brew')) return { x: 32, y: 29 };
  if (name.includes('latte')) return { x: 24, y: 72 };
  if (name.includes('macchiato') || name.includes('cappuccino')) return { x: 68, y: 39 };
  if (name.includes('mocha') || name.includes('chocolate')) return { x: 83, y: 74 };
  if (name.includes('matcha')) return { x: 62, y: 26 };
  if (name.includes('tea')) return { x: 54, y: 80 };
  if (name.includes('instant') || name.includes('pod')) return { x: 38, y: 57 };
  return { x: 20 + (index * 17) % 65, y: 28 + (index * 23) % 55 };
};

const DrinkFinder = ({ onAddToCart, onOrderRequired, user }) => {
  const graphRef = useRef(null);
  const [drinks, setDrinks] = useState(FALLBACK_DRINKS);
  const [point, setPoint] = useState({ x: 68, y: 39 });
  const [dragging, setDragging] = useState(false);
  const [addedId, setAddedId] = useState(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8081';
    fetch(`${apiUrl}/api/menu`)
      .then((response) => {
        if (!response.ok) throw new Error(`Menu request failed (${response.status})`);
        return response.json();
      })
      .then((items) => {
        if (Array.isArray(items) && items.length) {
          setDrinks(items.filter((item) =>
            item.available !== false &&
            !(Number.isFinite(Number(item.stockQuantity)) && Number(item.stockQuantity) <= 0) &&
            !/accessor/i.test(item.category || '') &&
            !/flask|mug|cup/i.test(item.name || '')
          ));
        }
      })
      .catch(() => setDrinks(FALLBACK_DRINKS));
  }, []);

  const profiles = useMemo(
    () => drinks.map((item, index) => ({ item, ...getDrinkPoint(item, index) })),
    [drinks]
  );
  const recommendation = profiles.reduce((closest, profile) => {
    const distance = (profile.x - point.x) ** 2 + (profile.y - point.y) ** 2;
    return !closest || distance < closest.distance ? { ...profile, distance } : closest;
  }, null);

  const movePoint = (clientX, clientY) => {
    const bounds = graphRef.current?.getBoundingClientRect();
    if (!bounds) return;
    setPoint({
      x: Math.max(5, Math.min(95, ((clientX - bounds.left) / bounds.width) * 100)),
      y: Math.max(8, Math.min(92, ((clientY - bounds.top) / bounds.height) * 100)),
    });
  };

  const handlePointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    movePoint(event.clientX, event.clientY);
  };

  const handleAdd = () => {
    if (!recommendation) return;
    if (!user) {
      onOrderRequired();
      return;
    }
    onAddToCart(recommendation.item);
    setAddedId(recommendation.item.id || recommendation.item._id);
    window.setTimeout(() => setAddedId(null), 1800);
  };

  const recommendationId = recommendation?.item.id || recommendation?.item._id;

  return (
    <section className={`drink-finder${isOpen ? ' is-open' : ''}`} aria-labelledby="drink-finder-title">
      {!isOpen ? (
        <div className="drink-finder-invite">
          <p>Can’t figure out what you want to drink?</p>
          <button type="button" onClick={() => setIsOpen(true)}>Help me choose</button>
        </div>
      ) : (
      <>
      <div className="drink-finder-heading">
        <span className="drink-finder-eyebrow">FIRST TIME IN?</span>
        <h2 id="drink-finder-title">Find your drink</h2>
        <p>Move the pin toward what you’re in the mood for. We’ll find the closest match on our menu.</p>
      </div>

      <div className="drink-finder-layout">
        <div className="drink-mood-graph-wrap">
          <div className="drink-mood-graph" ref={graphRef} onPointerDown={handlePointerDown} onPointerMove={(event) => dragging && movePoint(event.clientX, event.clientY)} onPointerUp={() => setDragging(false)} onPointerCancel={() => setDragging(false)} aria-label="Drink mood graph. Move the cup with a pointer or use the arrow keys.">
            <span className="drink-axis-top">WAKE ME UP</span>
            <span className="drink-axis-bottom">SOMETHING EASY</span>
            <span className="drink-axis-left">JUST COFFEE</span>
            <span className="drink-axis-right">WARM &amp; COZY</span>

            {profiles.map(({ item, x, y }) => (
              <button
                type="button"
                className="drink-graph-marker"
                key={item.id || item._id || item.name}
                style={{ left: `${x}%`, top: `${y}%` }}
                aria-label={`Choose ${item.name}`}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  setPoint({ x, y });
                }}
              >
                <span className="drink-marker-image">
                  {(item.imageUrl || item.image_url || item.image)
                    ? <img src={item.imageUrl || item.image_url || item.image} alt="" loading="lazy" />
                    : <span aria-hidden="true">☕</span>}
                </span>
                <span className="drink-marker-label">{item.name}</span>
              </button>
            ))}

            <button
              type="button"
              className={`drink-mood-cup${dragging ? ' is-dragging' : ''}`}
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
              aria-label="Drink finder pin. Use arrow keys to move it."
              aria-valuetext={recommendation ? `Closest drink: ${recommendation.item.name}` : 'Choose a drink mood'}
              onPointerDown={(event) => {
                event.stopPropagation();
                graphRef.current?.setPointerCapture(event.pointerId);
                setDragging(true);
                movePoint(event.clientX, event.clientY);
              }}
              onKeyDown={(event) => {
                const steps = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] };
                const step = steps[event.key];
                if (!step) return;
                event.preventDefault();
                setPoint((current) => ({
                  x: Math.max(5, Math.min(95, current.x + step[0])),
                  y: Math.max(8, Math.min(92, current.y + step[1])),
                }));
              }}
            >
              <svg viewBox="0 0 58 68" aria-hidden="true" focusable="false">
                <path d="M29 64S7 42.3 7 26a22 22 0 1 1 44 0c0 16.3-22 38-22 38Z" fill="#F1E8D7" stroke="#F3D0A7" strokeWidth="3" />
                <circle cx="29" cy="26" r="14" fill="#A37764" />
                <path d="M23 22c1.5-3.2 7.5-4 10.5-1.4 3.1 2.7 1.6 8.7-1.4 11-2.7 2-7.3 1-9.1-2-1.2-2-.8-5.3 0-7.6Z" fill="#F8EBD9" />
                <path d="M28 19.5c1.5 3.8 1.4 8.1-.1 12" fill="none" stroke="#A37764" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <p className="drink-finder-hint">Drag the pin, tap a drink, or use the arrow keys.</p>
        </div>

        {recommendation && (
          <article className="drink-recommendation" aria-live="polite">
            <span className="drink-recommendation-eyebrow">YOUR MATCH</span>
            {(recommendation.item.imageUrl || recommendation.item.image_url || recommendation.item.image)
              ? <img className="drink-recommendation-image" src={recommendation.item.imageUrl || recommendation.item.image_url || recommendation.item.image} alt={recommendation.item.name} />
              : <div className="drink-recommendation-image drink-recommendation-placeholder" aria-hidden="true">☕</div>}
            <div className="drink-recommendation-copy">
              <div className="drink-recommendation-title-row">
                <h3>{recommendation.item.name}</h3>
                <span>${Number(recommendation.item.price || 0).toFixed(2)}</span>
              </div>
              <p>{recommendation.item.description}</p>
              <button type="button" className="drink-recommendation-button" onClick={handleAdd}>
                {addedId === recommendationId ? 'Added to bag' : user ? 'Add to bag' : 'Sign in to order'}
              </button>
            </div>
          </article>
        )}
      </div>
      </>
      )}
    </section>
  );
};

export default DrinkFinder;
