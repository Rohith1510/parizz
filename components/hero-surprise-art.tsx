import Image from 'next/image';
import './hero-surprise-art.css';

export function HeroSurpriseArt({ state }: { state?: 'revealing' | 'settled' }) {
  return (
    <div
      className="surprise-artwork"
      data-state={state}
      role="img"
      aria-label="Gift inspiration: a bouquet, curated hamper and teddy bear."
    >
      <div className="surprise-still-life">
        <div className="surprise-layer surprise-layer--bouquet">
          <Image
            src="/illustrations/gift-bouquet-v3.png"
            alt=""
            width={1086}
            height={1448}
            sizes="(max-width: 600px) 55vw, 260px"
            loading="eager"
          />
        </div>
        <div className="surprise-layer surprise-layer--hamper">
          <Image
            src="/illustrations/gift-hamper-v3.png"
            alt=""
            width={1448}
            height={1086}
            sizes="(max-width: 600px) 70vw, 340px"
            loading="eager"
          />
        </div>
        <div className="surprise-layer surprise-layer--teddy">
          <Image
            src="/illustrations/gift-teddy-v3.png"
            alt=""
            width={1086}
            height={1448}
            sizes="(max-width: 600px) 36vw, 170px"
            loading="eager"
          />
        </div>
      </div>
    </div>
  );
}
