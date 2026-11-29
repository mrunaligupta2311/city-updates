import {
  ArrowDownToLine,
  ArrowRight,
  Bell,
  CheckCircle2,
  MapPin,
  Navigation,
  ShieldCheck,
  Smartphone,
  Construction,
} from 'lucide-react';

const APK_URL =
  'https://github.com/mrunaligupta2311/city-updates/releases/download/v1.0.1/71959c70-cdda-4bfa-83c3-e1c314ca57a5_3b18c5bb-9e79-42e6-b09a-0e2a22b85330.apk';

export default function DownloadPage() {
  return (
    <div className="download-page">
      <header className="download-header">
        <a href="/" className="download-brand">
          <span className="download-brand-icon"><MapPin size={23} /></span>
          <span>City<span>Updates</span></span>
        </a>
        <a href="/" className="download-header-link">Explore platform <ArrowRight size={15} /></a>
      </header>

      <main>
        <section className="download-hero">
          <div className="download-badge">
            <span className="download-live-dot" /> MADE FOR YOUR CITY
          </div>

          <h1>
            Your city.<br />
            <span>Your updates.</span>
          </h1>

          <p className="download-description">
            Stay informed about road construction, infrastructure updates
            and road conditions around Vadodara.
          </p>

          <div className="download-actions">
            <a className="download-primary-button" href={APK_URL}>
              <ArrowDownToLine size={21} />
              Download for Android
              <ArrowRight size={18} />
            </a>
            <span className="download-version">Android APK · Version 1.0.1</span>
          </div>

          <div className="download-trust">
            <ShieldCheck size={17} />
            Official City Updates application
          </div>
        </section>

        <section className="download-preview">
          <div className="download-phone">
            <div className="download-phone-top">
              <span>9:41</span><span>● ● ●</span>
            </div>
            <div className="download-app-heading">
              <div className="download-mini-logo"><MapPin size={18} /></div>
              <div><strong>City Updates</strong><small>Vadodara, Gujarat</small></div>
              <Bell size={19} />
            </div>
            <div className="download-map">
              <div className="download-map-road road-one" />
              <div className="download-map-road road-two" />
              <div className="download-map-road road-three" />
              <span className="map-pin pin-one"><MapPin size={19} /></span>
              <span className="map-pin pin-two"><MapPin size={19} /></span>
              <span className="map-location-label">VADODARA</span>
            </div>
            <div className="download-phone-section">
              <strong>Official Civic Updates</strong>
              <div className="download-update-card">
                <span className="download-update-icon"><Construction size={19} /></span>
                <span><b>Infrastructure updates</b><small>Official civic notices</small></span>
                <ArrowRight size={16} />
              </div>
              <div className="download-update-card">
                <span className="download-update-icon"><Navigation size={19} /></span>
                <span><b>Road conditions</b><small>Explore local updates</small></span>
                <ArrowRight size={16} />
              </div>
            </div>
          </div>
          <div className="download-preview-caption">
            <span className="download-caption-dot" />
            Stay connected with your city
          </div>
        </section>

        <section className="download-features">
          <div className="download-section-heading">
            <span>BUILT FOR CITIZENS</span>
            <h2>Know what's happening around you.</h2>
          </div>
          <div className="download-feature-grid">
            <article><MapPin /><h3>Nearby roadwork</h3><p>Explore available infrastructure updates around your location.</p></article>
            <article><Navigation /><h3>Route awareness</h3><p>View road information and understand potential route impacts.</p></article>
            <article><Bell /><h3>Civic updates</h3><p>Access official civic notices and infrastructure information.</p></article>
          </div>
        </section>

        <section className="download-bottom">
          <div>
            <Smartphone size={27} />
            <h2>Take City Updates with you.</h2>
            <p>Download the Android app and stay informed.</p>
          </div>
          <a href={APK_URL} className="download-bottom-button">
            Download APK <ArrowDownToLine size={18} />
          </a>
        </section>

        <section className="download-install-note">
          <CheckCircle2 size={18} />
          <p>After downloading, open the APK file to install. Android may ask you to allow installation from your browser.</p>
        </section>
      </main>

      <footer className="download-footer">
        <a href="/" className="download-brand">
          <span className="download-brand-icon"><MapPin size={19} /></span>
          <span>City<span>Updates</span></span>
        </a>
        <span>© 2026 City Updates · Vadodara, Gujarat</span>
      </footer>
    </div>
  );
}
