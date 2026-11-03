import BenefitsSection from '../sections/BenefitsSection/BenefitsSection';
import BestSellersSection from '../sections/BestSellersSection/BestSellersSection';
// import FeaturedFramesSection from '../sections/FeaturedFramesSection/FeaturedFramesSection';
import FragranceBannerSection from '../sections/FragranceBannerSection/FragranceBannerSection';
import HeroSection from '../sections/HeroSection/HeroSection';
// import PromoDuoSection from '../sections/PromoDuoSection/PromoDuoSection';
import ShopBySection from '../sections/ShopBySection/ShopBySection';
// import WearlySection from '../sections/WearlySection/WearlySection';

export default function LandingPage() {
  return (
    <div className="pb-10">
      <HeroSection />
      <BestSellersSection />
      <FragranceBannerSection />
      {/* <FeaturedFramesSection /> */}
      {/* <WearlySection /> */}
      {/* <PromoDuoSection /> */}
      <BenefitsSection />
      <ShopBySection />
    </div>
  );
}
