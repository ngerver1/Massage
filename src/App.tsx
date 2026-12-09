import { useState } from 'react';
import { BodyBack } from './body/BodyBack';
import { BodyFront } from './body/BodyFront';
import { areaLabel, zoneById, type AreaId, type ZoneId } from './body/zones';

type Tap = { zoneId: ZoneId; areaId: AreaId };

export function App() {
  const [tap, setTap] = useState<Tap | null>(null);

  const onTap = (zoneId: ZoneId) => {
    const { areaId } = zoneById(zoneId);
    console.log('[pain-map] tapped zone', zoneId, `(${areaId})`);
    setTap({ zoneId, areaId });
  };

  const bodyProps = { activeAreaId: tap?.areaId ?? null, onTap };

  return (
    <div className="app">
      <header className="app__header">
        <h1>Pain Map</h1>
        <p className="app__hint">Tap where it hurts</p>
      </header>

      <main className="bodies">
        <figure className="body">
          <figcaption>Front</figcaption>
          <BodyFront {...bodyProps} />
        </figure>
        <figure className="body">
          <figcaption>Back</figcaption>
          <BodyBack {...bodyProps} />
        </figure>
      </main>

      <section className="sheet" aria-live="polite">
        {tap ? (
          <>
            <h2 className="sheet__title">{areaLabel(tap.areaId)}</h2>
            <p className="sheet__meta">
              Zone <code>{tap.zoneId}</code>
            </p>
            <p className="sheet__note">Muscle targets arrive in milestone 3.</p>
          </>
        ) : (
          <p className="sheet__note">Tap an area on either body. Its zone id shows here.</p>
        )}
        <p className="sheet__footer">Suggestions to try, not a diagnosis.</p>
      </section>
    </div>
  );
}
