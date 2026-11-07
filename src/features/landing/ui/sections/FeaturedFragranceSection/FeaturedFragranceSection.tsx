'use client';

import Image from 'next/image';
import Link from 'next/link';

import { useLandingProduct } from '@/features/landing/lib/useLandingProduct';
import { useLandingData } from '@/features/landing/lib/useLandingData';
import FeaturedProductCard from '../FeaturedProductCard/FeaturedProductCard';
import { landingSection } from '../landingSectionClasses';

export default function FeaturedFragranceSection() {
  const { featuredFragrance } = useLandingData();
  const catalogProduct = useLandingProduct(featuredFragrance.product.id);

  return (
    <section className={landingSection.section}>
      <div className={landingSection.sectionContent}>
        <div className={landingSection.splitGrid}>
          <FeaturedProductCard
            href={featuredFragrance.product.href}
            image={featuredFragrance.product.image}
            title={featuredFragrance.product.title}
            price={catalogProduct?.price ?? featuredFragrance.product.price}
            compareAt={catalogProduct?.compareAt}
            badge={catalogProduct?.badge}
          />
          <Link
            href={featuredFragrance.product.href}
            className="relative order-first block aspect-3/4 overflow-hidden bg-[#f5f5f5] md:order-0 md:aspect-auto md:min-h-130"
          >
            <Image
              src={featuredFragrance.editorial.src}
              alt={featuredFragrance.editorial.alt}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              quality={80}
              className="object-cover"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
