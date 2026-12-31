const SLIDES = [
  { img: "/images/biryani.png", pos: "center", title: "Homemade, made to order", sub: "Order 1 day before · Pickup in Mutrah" },
  { img: "/images/samosa.png", pos: "40% center", title: "Crispy samosas & kababs", sub: "Frozen packs of 15, ready to fry" },
  { img: "/images/biryani.png", pos: "30% 70%", title: "Order in a few taps", sub: "Add dishes, then send on WhatsApp" },
];

export default function Hero() {
  return (
    <div className="hero-wrap">
      <div className="hero" aria-label="Flavor Forge highlights">
        {SLIDES.map((s, i) => (
          <div
            key={i}
            className="hero-slide"
            style={{ animationDelay: `${i * 4}s`, opacity: i === 0 ? 1 : 0 }}
            aria-hidden={i !== 0}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.img} alt="" style={{ objectPosition: s.pos }} />
            <div className="hero-shade" />
            <div className="hero-text">
              <p className="hero-title">{s.title}</p>
              <p className="hero-sub">{s.sub}</p>
            </div>
          </div>
        ))}
        <div className="hero-dots" aria-hidden="true">
          {SLIDES.map((_, i) => (
            <span key={i} style={{ animationDelay: `${i * 4}s`, opacity: i === 0 ? 1 : 0.25 }} />
          ))}
        </div>
      </div>
    </div>
  );
}
