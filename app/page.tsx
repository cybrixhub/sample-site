import Header from "@/components/Header";
import Hero from "@/components/home/Hero";
import Listings from "@/components/home/Listings";
import Towers from "@/components/towers/Towers";
import About from "@/components/home/About";
import Contact from "@/components/Contact";

export default function Home() {
  return (
    <>
      <Header overHero />
      <main>
        <Hero />
        <Listings />
        <Towers />
        <About />
        <Contact />
      </main>
    </>
  );
}
