import PremiumAktivovan from "./AktivovanKlient";

/** Po zaplacení Premium. ?pas=1 = Pas do přijímaček (jednorázově do 30. 4. 2027). */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  return <PremiumAktivovan pas={sp.pas === "1"} />;
}
