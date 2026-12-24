import DoctorDataRights from "@/components/legal/DoctorDataRights";
import DoctorAiTips from "@/components/doctors/DoctorAiTips";
import DoctorQuickActions from "@/components/doctors/DoctorQuickActions";
import CompareBar from "@/components/doctors/CompareBar";
import { useEffect, useState } from "react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { hasCoordinates, type PatientLocation } from "@/lib/doctorDirectory";
import { supabase } from "@/integrations/supabase/client";
import DoctorAvatar from "@/components/doctors/DoctorAvatar";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Stethoscope, Star, MapPin, Award, Languages, ChevronLeft,
  Building2, Calendar, ShieldCheck,
  Info,
} from "lucide-react";
import SocialVideoShowcase from "@/components/media/SocialVideoShowcase";
import RecommendedAnalyses from "@/components/doctors/RecommendedAnalyses";
import NearbyDoctorsMap from "@/components/doctors/NearbyDoctorsMap";
import DoctorServicesSection from "@/components/doctors/DoctorServicesSection";
import DoctorConsultActions from "@/components/doctors/DoctorConsultActions";
import DoctorVerifiedReviews from "@/components/doctors/DoctorVerifiedReviews";
import DoctorBookingWizard from "@/components/doctors/DoctorBookingWizard";
import DoctorAvailabilityCalendar from "@/components/doctors/DoctorAvailabilityCalendar";
import MyDoctorAppointments from "@/components/doctors/MyDoctorAppointments";
import BookingDetailsDialog from "@/components/doctors/BookingDetailsDialog";

import { getServiceTemplates } from "@/data/doctorServiceTemplates";

interface Doctor {
  id: string; slug: string; name: string; verified_at?: string | null; rank: string | null;
  experience: number | null; photo_url: string | null;
  rating: number | null; reviews_count: number | null;
  primary_specialty: string | null; primary_region: string | null;
  clinic_id: string | null; bio: string | null;
  services: string[] | null; languages: string[] | null;
}

const DoctorExternalDetailPage = () => {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const [focusLocation, setFocusLocation] = useState<PatientLocation | null>(null);
  const [pickedSlot, setPickedSlot] = useState({ date: params.get("date") ?? "", time: params.get("time") ?? "" });
  const [doc, setDoc] = useState<Doctor | null>(null);
  const [clinic, setClinic] = useState<any>(null);
  const [related, setRelated] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookOpen, setBookOpen] = useState(params.get("book") === "1");

  useEffect(() => {
    (async () => {
      if (!slug) return;
      setLoading(true);
      setDoc(null);
      setClinic(null); setRelated([]); setFocusLocation(null);
      const { data } = await supabase.from("doctors_external")
        .select("*").eq("slug", slug).maybeSingle();
      if (data) {
        setDoc(data as Doctor);
        const coordinates: { latitude: number | null; longitude: number | null } = { latitude: data.latitude, longitude: data.longitude };
        if (hasCoordinates(coordinates)) setFocusLocation(coordinates);
        else {
          const { default: locations } = await import("@/data/doctorLocationSources.json");
          const location = (locations as Record<string, PatientLocation>)[data.id];
          if (location) setFocusLocation(location);
        }
        if (data.clinic_id) {
          const { data: cl } = await supabase.from("registered_clinics")
            .select("id,name,address,phone,latitude,longitude,category")
            .eq("id", data.clinic_id).maybeSingle();
          setClinic(cl);
        }
        // related by specialty
        if (data.primary_specialty) {
          const { data: rel } = await supabase.from("doctors_external")
            .select("id,slug,name,photo_url,rating,primary_specialty,primary_region")
            .eq("primary_specialty", data.primary_specialty)
            .neq("id", data.id)
            .order("rating", { ascending: false })
            .limit(6);
          setRelated(rel || []);
        }
      }
      setLoading(false);
    })();
  }, [slug]);



  if (loading) return (
    <div className="min-h-screen bg-background pb-40 lg:pb-0 break-words"><Header />
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <Skeleton className="h-64 rounded-2xl" />
      </div></div>
  );

  if (!doc) return (
    <div className="min-h-screen bg-background pb-40 lg:pb-0 break-words"><Header />
      <div className="container mx-auto px-4 py-16 max-w-4xl text-center">
        <SEO title="Shifokor topilmadi | Med1.uz" description="Ushbu profil mavjud emas yoki ommaga ochiq emas." path={`/doctors/ext/${slug ?? ""}`} noindex /><h1 className="text-2xl font-bold">Shifokor topilmadi</h1>
        <Link to="/doctors"><Button className="mt-4">Katalogga qaytish</Button></Link>
      </div></div>
  );

  return (
    <div className="min-h-screen bg-background pb-40 lg:pb-0 break-words">
      <SEO
        title={`${doc.name} — ${doc.primary_specialty} | Med1.uz`}
        description={`${doc.name}, ${doc.primary_specialty}${doc.experience ? `, ${doc.experience} yil tajriba` : ""}. ${doc.primary_region ?? ""}. Med1.uz shifokorlar katalogi.`}
        path={`/doctors/ext/${doc.slug}`}
      />
      <Header />

      <BookingDetailsDialog code={params.get("booking")} doctorId={doc.id} doctorName={doc.name} slug={doc.slug} specialty={doc.primary_specialty} address={clinic?.address} onClose={() => { const next = new URLSearchParams(params); next.delete("booking"); setParams(next, { replace: true }); }} />

      <section className="bg-gradient-to-br from-primary/10 via-background to-secondary/10 py-8">
        <div className="container mx-auto px-4 max-w-5xl">
          <Link to="/doctors" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-4">
            <ChevronLeft className="w-4 h-4" /> Barcha shifokorlar
          </Link>
          <div className="bg-card rounded-2xl border p-4 sm:p-6 md:p-8 flex flex-col md:flex-row gap-6">
            <DoctorAvatar
              name={doc.name}
              photoUrl={doc.photo_url}
              specialty={doc.primary_specialty}
              rounded="rounded-2xl"
              className="w-32 h-32 md:w-40 md:h-40 border-2 shrink-0 text-4xl"
            />
            <div className="flex-1 min-w-0">
              <h1 className="font-heading text-2xl md:text-3xl font-bold">{doc.name}</h1>
              <p className="text-primary font-semibold mt-1">{doc.primary_specialty}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                {doc.rank && <Badge variant="outline"><Award className="w-3 h-3 mr-1" />{doc.rank}</Badge>}
                {doc.experience != null && doc.experience > 0 && (
                  <Badge variant="outline">{doc.experience} yil tajriba</Badge>
                )}
                {doc.primary_region && (
                  <Badge variant="outline"><MapPin className="w-3 h-3 mr-1" />{doc.primary_region}</Badge>
                )}
                {doc.verified_at && <Badge className="bg-medical-green/10 text-medical-green border-medical-green/20">
                  <ShieldCheck className="w-3 h-3 mr-1" /> Med1.uz tasdiqlagan
                </Badge>}
              </div>
              <div className="flex flex-wrap items-center gap-4 mt-4">
                {doc.rating != null && doc.rating > 0 && (
                  <div className="flex items-center gap-1">
                    <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                    <span className="font-bold text-lg">{Number(doc.rating).toFixed(1)}</span>
                    {doc.reviews_count != null && doc.reviews_count > 0 && (
                      <span className="text-sm text-muted-foreground">({doc.reviews_count} sharh)</span>
                    )}
                  </div>
                )}
                {doc.languages && doc.languages.length > 0 && (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Languages className="w-4 h-4" /> {doc.languages.join(", ")}
                  </div>
                )}
              </div>
              <DoctorQuickActions className="mt-4" doctorId={doc.id} name={doc.name} specialty={doc.primary_specialty} photoUrl={doc.photo_url} route={`/doctors/ext/${doc.slug}`} />
              <div className="grid grid-cols-1 gap-2 mt-5 sm:flex sm:flex-wrap">
                <Button className="gap-2 min-h-11 w-full sm:w-auto" onClick={() => setBookOpen(true)}>
                  <Calendar className="w-4 h-4" /> Qabulga yozilish
                </Button>
                <DoctorConsultActions doctorId={doc.id} doctorName={doc.name} onBook={() => setBookOpen(true)} />
              </div>
              <DoctorBookingWizard
                open={bookOpen}
                onOpenChange={setBookOpen}
                doctorId={doc.id}
                doctorName={doc.name}
                doctorSlug={doc.slug}
                initialDate={pickedSlot.date}
                initialTime={pickedSlot.time}
                services={getServiceTemplates(doc.primary_specialty).map((t) => ({ ...t, id: null }))}
              />
            </div>
          </div>
        </div>
      </section>
      <aside role="note" data-testid="doctor-source-notice" className="container mx-auto max-w-5xl px-4 pt-4">
        <div className="flex items-start gap-3 rounded-2xl border border-medical-orange/40 bg-medical-orange/10 p-4 text-sm">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-medical-orange" />
          <p className="leading-relaxed">
            <b>Eslatma.</b> {doc.verified_at ? "Ushbu profil Med1.uz tomonidan tekshirilgan." : "Ushbu profil ochiq manbalar asosida tuzilgan ma’lumotnoma bo‘lib, shifokorning o‘zi tomonidan tasdiqlanmagan."} Ma’lumot eskirgan bo‘lishi mumkin; qabulga borishdan oldin klinika bilan aniqlashtiring. Bu sizning profilingiz bo‘lsa, uni tuzatish yoki olib tashlashni so‘rashingiz mumkin.{" "}
            <a href="#profil-huquqlari" className="font-semibold text-primary underline">Tuzatish yoki olib tashlash</a>
          </p>
        </div>
      </aside>

      <section className="py-8">
        <div className="container mx-auto px-4 max-w-5xl grid md:grid-cols-3 gap-6">
          <div className="min-w-0 md:col-span-2 space-y-6">
            <div className="bg-card rounded-2xl border p-4 sm:p-6">
              <h2 className="font-heading font-bold text-lg mb-2">Shifokor haqida</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {doc.bio || `${doc.name} — ${doc.primary_specialty}${doc.experience ? `, ${doc.experience} yildan ortiq amaliy tajribaga ega` : ""}. ${doc.rank ? doc.rank + ". " : ""}${doc.primary_region ? doc.primary_region + " hududida faoliyat yuritadi. " : ""}Barcha kasalliklarni zamonaviy usullar bilan tashxislaydi va davolaydi.`}
              </p>
            </div>

            <DoctorAiTips doctorName={doc.name} specialty={doc.primary_specialty} experience={doc.experience} online />

            <DoctorServicesSection
              doctorId={doc.id}
              doctorName={doc.name}
              doctorSlug={doc.slug}
              specialty={doc.primary_specialty}
              extraServices={doc.services}
            />

            <DoctorAvailabilityCalendar doctorId={doc.id} onPickSlot={(date, time) => { setPickedSlot({ date, time }); setBookOpen(true); }} />

            <MyDoctorAppointments doctorId={doc.id} doctorName={doc.name} />

            <RecommendedAnalyses specialty={doc.primary_specialty} />


            <div className="bg-card rounded-2xl border p-4 sm:p-6">
              <h2 className="font-heading font-bold text-lg mb-3 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" /> Yaqin atrofdagi shifokorlar
              </h2>
              <NearbyDoctorsMap specialty={doc.primary_specialty || undefined} focusLocation={focusLocation} height={420} />
            </div>


            <DoctorVerifiedReviews doctorId={doc.id} />

          </div>

          <div className="space-y-4">
            {clinic ? (
              <div className="bg-card rounded-2xl border p-5">
                <h3 className="font-heading font-bold flex items-center gap-2 mb-2">
                  <Building2 className="w-4 h-4" /> Klinika
                </h3>
                <Link to={`/clinic/${clinic.id}`} className="text-primary font-semibold text-sm hover:underline">
                  {clinic.name}
                </Link>
                {clinic.address && <p className="text-xs text-muted-foreground mt-1">{clinic.address}</p>}
              </div>
            ) : (
              <div className="bg-card rounded-2xl border p-5 text-sm text-muted-foreground">
                <div className="flex items-center gap-2 font-semibold text-foreground mb-1">
                  <Building2 className="w-4 h-4" /> Klinika
                </div>
                Shifokor mustaqil qabul qiladi yoki klinika ma'lumoti keyinchalik qo'shiladi.
              </div>
            )}

            {related.length > 0 && (
              <div className="bg-card rounded-2xl border p-5">
                <h3 className="font-heading font-bold mb-3 text-sm">O'xshash shifokorlar</h3>
                <div className="space-y-3">
                  {related.map(r => (
                    <Link key={r.id} to={`/doctors/ext/${r.slug}`} className="flex items-center gap-3 hover:bg-muted/40 rounded-lg p-2 -m-2 transition">
                      <DoctorAvatar name={r.name} photoUrl={r.photo_url} className="w-10 h-10" rounded="rounded-lg" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{r.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{r.primary_region}</p>
                      </div>
                      {r.rating > 0 && (
                        <div className="flex items-center gap-0.5 text-xs">
                          <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                          {Number(r.rating).toFixed(1)}
                        </div>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {doc && (
        <section className="container mx-auto px-4 pb-10">
          <SocialVideoShowcase entityType="doctor_ext" entityId={doc.id} />
        </section>
      )}

      <CompareBar aboveActions />
      <div id="profil-huquqlari" className="container mx-auto max-w-5xl scroll-mt-24 px-4"><DoctorDataRights doctorId={doc.id} /></div>
      <Footer />
    </div>
  );
};

export default DoctorExternalDetailPage;
