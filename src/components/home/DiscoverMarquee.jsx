import { Link } from 'react-router-dom';
import { Arrow } from '../ui.jsx';
import MomentumRing from './MomentumRing.jsx';

/* Home: "Discover" — heading + a 3D momentum ring of the projects that have
   real images (no placeholder cards). */
export default function DiscoverMarquee({ projects }) {
  const withImages = projects.filter((p) => p.cover);

  return (
    <section className="section discover" aria-labelledby="discover-title" data-carry>
      <div className="container">
        <div className="discover__head" data-reveal>
          <div>
            <p className="eyebrow">Selected works</p>
            <h2 className="display discover__title" id="discover-title">Discover</h2>
          </div>
          <div className="discover__side">
            <p className="section-head__text">A collection of designs, experiments and visual explorations across different mediums.</p>
            <Link className="btn btn--pink" to="/gallery">View gallery <Arrow /></Link>
          </div>
        </div>
      </div>
      <MomentumRing projects={withImages.length ? withImages : projects} />
    </section>
  );
}
