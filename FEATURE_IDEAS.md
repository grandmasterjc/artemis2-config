# Feature idea bank

The Wednesday article is an explanatory feature, the kind of piece that could
run in a popular-science magazine such as Illustrert Vitenskap: it takes a
question many readers already have about Artemis, the moon or spaceflight and
answers it properly, with concrete numbers, named sources and a clear
explanation of how things work. It does not need a news hook and it should
not be forced into a critical or "is NASA failing?" frame.

The Wednesday routine picks the highest-ranked idea with status `open`,
writes it, and marks it `used` with the date and article id. The owner can
reorder, add or strike ideas at any time; the order in this file is the
priority.

## How to use this file

- Take the first `open` idea from the top unless something in the news makes
  a lower one clearly more timely (a launch, a spacewalk, a new study). A
  timely peg can open the article, but the article still answers the
  question rather than reporting the event.
- Before writing, check `state/publish_history.txt` and `drafts/` for overlap.
  Where an entry has an overlap note, the new piece must take the angle given
  there, not repeat the earlier article.
- The "Start with" sources are leads, not facts. Verify every number against
  a primary source before it goes in a draft.
- After writing, change the status to `used YYYY-MM-DD {article_id}`.
- After an article is published, add at least one new idea (owner's rule,
  2026-09-24). A question the published article raised but did not answer
  is a good source.
- When you notice a question readers keep asking (comment threads, replies to
  our social posts, search suggestions), add it to the list with a one-line
  reason. Keep the list at 15 or more open ideas.

## The list

### 1. How a spacesuit survives the moon's temperature swings
Status: used 2026-09-23 spacesuit-temperature-extremes-september-23
Question: The lunar surface runs from well above boiling in sunlight to
colder than anywhere on Earth in shadow. How does a suit keep a person alive
across both, sometimes within a few steps?
What the piece explains: why there is no air to carry heat, radiation versus
conduction, the layers of the AxEMU suit, the liquid cooling garment, how
the suit rejects heat with a sublimator, and why permanently shadowed craters
at the south pole are the hardest case.
Start with: NASA xEVA / AxEMU material, Axiom Space suit briefings, NASA
Lunar Reconnaissance Orbiter (LRO) Diviner temperature data.
Overlap: `artemis-suit-schedule-gap-september-2` covered the suit's schedule,
not its engineering. Keep this one about how the suit works.

### 2. How NASA plans to protect astronauts' health on the moon
Status: used 2026-09-30 moon-astronaut-health-hazards-september-30
Question: What does living on the moon do to a human body, and what does
NASA actually do about it?
What the piece explains: NASA's Human Research Program groups the risks of
deep space as five hazards (radiation, isolation and confinement, distance
from Earth, gravity fields, hostile and closed environments). Take each in
turn: what the evidence says, what Apollo and the International Space
Station taught, and the countermeasures planned for Artemis.
Start with: NASA Human Research Program "5 hazards of human spaceflight",
NASA radiation dosimetry from Artemis 1 (MARE, Helga and Zohar), Apollo
medical reports.

### 3. The five biggest risks in the Artemis program
Status: used 2026-10-14 artemis-biggest-risks-october-14
Question: What could realistically go wrong, and how is each risk being
handled?
What the piece explains: an even-handed ranking with the reasoning behind
each: lander readiness, in-orbit refueling, the heat shield, suits and
surface operations, and budget and politics. For each one, explain the
engineering or institutional problem and the mitigation, not just the worry.
Start with: NASA Office of Inspector General (OIG) and Government
Accountability Office (GAO) reports, Aerospace Safety Advisory Panel (ASAP)
minutes.
Overlap: many earlier articles touch single risks. The value here is the
overview and the comparison between them. Tone is explanatory, not alarmist.

### 4. How far behind the United States is China, really
Status: used 2026-10-21 china-us-moon-hardware-october-21
Question: Who is actually ahead in the race back to the moon, measured in
hardware that has flown?
What the piece explains: a side-by-side of the two programs' rockets,
landers, suits and test flights, with dates of what has flown and what has
not, and what "first" would even mean.
Start with: China Manned Space Agency (CMSA) statements on Long March 10,
Mengzhou and Lanyue, NASA program status.
Overlap: `moon-race-fact-check-august-5` answered "Is NASA losing?" as a
fact-check. Write this as a hardware comparison and an update on what has
changed since August, and check that enough has changed to justify it.

### 5. Why moon dust is one of the hardest problems on the surface
Status: used 2026-10-07 moon-dust-apollo-artemis-october-7
Question: Why did Apollo astronauts call lunar dust one of their biggest
problems, and what is different this time?
What the piece explains: how dust forms without wind or water, why the grains
are sharp and electrostatically charged, what it did to Apollo suits, seals
and lungs, and how Artemis hardware is designed against it.
Start with: Apollo 17 crew debriefs, NASA Lunar Surface Innovation
Consortium dust work, NASA technical reports on regolith.

### 6. Why spacesuit gloves are the hardest part of the suit
Status: used 2026-10-28 spacesuit-gloves-october-28 (draft held on main by owner's decision; to run Wednesday 2026-11-04, the next routine should review it, not rewrite it)
Question: Why do astronauts say the gloves are the most punishing part of a
spacewalk, and what changes for the moon?
What the piece explains: a pressurized glove fights every finger movement,
hand fatigue and fingernail damage from spacewalks, why gloves are custom
fitted, the trade between insulation and dexterity, and how moon gloves must
also grip tools and cold rocks for hours.
Start with: NASA studies on spacewalk hand injuries and glove design, NASA
Astronaut Glove Challenge, Axiom material on AxEMU gloves.
Added: 2026-09-24, from `spacesuit-temperature-extremes-september-23`,
which named gloves as a weak point without explaining them.

### 7. How you land on the moon without GPS
Status: used 2026-11-11 moon-landing-navigation-november-11
Question: How does a lander know where it is and find a safe spot to touch
down?
What the piece explains: inertial navigation, terrain-relative navigation,
hazard detection with lidar, how the Apollo 11 landing was done by hand, and
what recent robotic landers (and the ones that tipped over) taught.
Start with: NASA Safe and Precise Landing Integrated Capabilities Evolution
(SPLICE), Intuitive Machines and Firefly mission reports.

### 8. Why NASA is going to the lunar south pole
Status: used 2026-11-18 lunar-south-pole-november-18
Question: Why not go back to where Apollo landed?
What the piece explains: water ice in permanently shadowed craters, how it
got there, how orbiters found it, why near-constant sunlight on some ridges
matters for power, and why the terrain makes landing harder.
Start with: LRO, Lunar Crater Observation and Sensing Satellite (LCROSS),
Chandrayaan results, NASA candidate landing regions.

### 9. How to keep a moon base powered through a two-week night
Status: used 2026-11-25 lunar-night-power-november-25
Question: The lunar night lasts about 14 Earth days. How do you keep people
warm and machines running?
What the piece explains: solar power and its limits, batteries, why NASA is
pursuing a small fission reactor, and what "peaks of eternal light" offer.
Start with: NASA Fission Surface Power project, Moon Base Phase One
documents.

### 10. Making oxygen and rocket fuel from moon rock
Status: used 2026-12-02 moon-oxygen-from-regolith-december-2
Question: Can astronauts live off the land on the moon?
What the piece explains: in-situ resource utilization (ISRU), how oxygen is
bound up in regolith, how ice could become water, air and propellant, and
where the technology actually stands.
Start with: NASA ISRU project pages, Moon to Mars Oxygen and Regolith
Extraction (MOXIE) results from Mars as the nearest flown precedent.

### 11. What a year in one-sixth gravity does to the human body
Status: used 2026-12-09 partial-gravity-body-december-9
Question: We know what weightlessness does. What about partial gravity?
What the piece explains: bone and muscle loss, fluid shifts and vision,
balance, how little data exists for partial gravity, and how Apollo's short
stays and the space station fill the gap.
Start with: NASA Human Research Program, studies on spaceflight-associated
neuro-ocular syndrome (SANS).
Overlap: complements idea 2; if idea 2 has run, go deeper here on gravity
alone.

### 12. Space radiation and the solar storm that fell between two Apollo flights
Status: used 2026-12-16 space-radiation-solar-storms-december-16
Question: How dangerous is radiation outside Earth's magnetic field, and what
happens if the Sun erupts during a mission?
What the piece explains: galactic cosmic rays versus solar particle events,
the August 1972 storm between Apollo 16 and 17, how Orion's storm shelter
works, and what Artemis 1's mannequins measured.
Start with: NASA Space Radiation Analysis Group, Artemis 1 MARE results, NOAA
Space Weather Prediction Center.

### 13. What time is it on the moon
Status: used 2026-12-23 moon-time-december-23
Question: Clocks run slightly faster on the moon. Why does that matter, and
who decides lunar time?
What the piece explains: relativity in plain terms, the microseconds per day
involved, why navigation needs a shared time standard, and the 2024 White
House direction to develop Coordinated Lunar Time.
Start with: White House Office of Science and Technology Policy memo (April
2024), NIST and NASA work on lunar timekeeping.

### 14. Who owns the moon
Status: used 2026-12-30 who-owns-the-moon-december-30
Question: Can a country or a company claim land or resources on the moon?
What the piece explains: the 1967 Outer Space Treaty, the Artemis Accords and
why so many countries have signed, the Chinese-Russian alternative, and the
open questions about mining.
Start with: United Nations Office for Outer Space Affairs, NASA Artemis
Accords signatory list.

### 15. How long it takes to get to the moon, and why the route matters
Status: open
Question: Apollo took three days. Why does an Artemis mission look so
different on a map?
What the piece explains: free-return trajectories, why Artemis uses a
near-rectilinear halo orbit, the fuel trade between fast and efficient
routes, and how Artemis 2 flew.
Start with: NASA Artemis 2 mission overview, trajectory papers on
near-rectilinear halo orbits.
Overlap: `artemis2-distance-counter-october-28` already explains the
free-return path and the distance record. Keep this one on why Artemis
uses a near-rectilinear halo orbit and the fast-versus-efficient trade.

### 16. How astronauts train for the moon
Status: open
Question: How do you practice walking, working and doing geology on the moon
while standing on Earth?
What the piece explains: the Neutral Buoyancy Lab, desert field tests in
Arizona, geology training modeled on Apollo, and simulations with flight
controllers.
Start with: NASA Johnson Space Center training releases, Desert Research and
Technology Studies (Desert RATS) and JETT field tests.

### 17. How a moon rocket's size is set by one equation
Status: open
Question: Why do moon rockets have to be so enormous?
What the piece explains: the rocket equation in plain language, why most of a
rocket is propellant, staging, and why refueling in orbit changes the math.
Start with: NASA educational material on the Tsiolkovsky equation, SLS and
Starship published figures.

### 18. What astronauts will actually do on the lunar surface
Status: open
Question: Once they land, what is the work?
What the piece explains: the science goals, sample collection and the tools
for it, deploying instruments, and how the surface timeline is planned hour
by hour.
Start with: Artemis 3 Science Definition Team report, NASA Artemis surface
science pages.

### 19. Why we can't just rebuild Apollo
Status: open
Question: We went to the moon in 1969. Why is it taking so long now?
What the piece explains: what Apollo cost in today's money, the lost
production lines and tooling, the different goals (staying rather than
visiting), and the safety standards of today.
Start with: NASA history office, budget data adjusted for inflation,
congressional records.

### 20. Why a moon landing blasts its own landing site with rocks
Status: open
Question: A lander's engine throws dust and grains at high speed. What does that do to the lander, to hardware nearby and to the site itself?
What the piece explains: why the lack of air sends grains out low and fast, what the Apollo landings showed (the dust that covered Surveyor 3), why a large lander such as Starship is a bigger version of the problem, and what NASA is testing to predict and reduce it, such as landing pads and plume-surface interaction experiments.
Start with: NASA technical reports on plume-surface interaction, Gaier's Apollo dust report (NASA/TM-2005-213610), NASA Lunar Surface Innovation Consortium dust work.
Added: 2026-10-08, from `moon-dust-apollo-artemis-october-7`, which said landings throw up the most dust but did not explain the physics.

### 21. How a launch escape system pulls a crew away from a failing rocket
Status: open
Question: If a rocket fails seconds after liftoff, how does a capsule get its crew clear in time, and why is the test at maximum aerodynamic stress the hard one?
What the piece explains: the escape motor on top of the capsule, why the abort is timed in fractions of a second, what changes between a pad abort and a test at maximum dynamic pressure (max-Q), how Orion's launch abort system and China's Mengzhou escape tower differ, and what the Artemis and Mengzhou test flights have shown so far.
Start with: NASA Orion Launch Abort System test reports (Ascent Abort-2), China Manned Space Agency statements on the Feb. 11, 2026 Mengzhou max-Q abort test.
Added: 2026-10-23, from `china-us-moon-hardware-october-21`, which called the Mengzhou escape test the furthest China's capsule has flown but did not explain what an escape system does.

### 22. Can you 3D-print a house on the moon?
Status: open
Question: Shipping building materials from Earth costs a fortune. Can astronauts build shelters, roads and landing pads out of the moon's own soil?
What the piece explains: why regolith is a building material at all, the main methods (sintering or melting it with lasers or microwaves, binding it into a concrete, piling it as loose shielding), what a printed wall has to stop (radiation, micrometeorites, the temperature swing between day and night), why landing pads are likely the first thing built, and where the technology actually stands. ICON's Project Olympus for NASA (a contract of $57.2 million announced in November 2022, running to 2028) is the natural case study, alongside what has been printed in vacuum chambers and with simulants.
Start with: NASA's Moon to Mars Planetary Autonomous Construction Technologies (MMPACT) project, NASA's November 2022 ICON contract release, ICON's Project Olympus material, ESA lunar construction studies.
Overlap: #20 covers why landing plumes throw debris; this piece covers how a pad would be built, so keep the plume physics to a sentence and link to it. #10 covers extracting oxygen and propellant from regolith, not building with it.
Added: 2026-10-20, from a reader tip that pointed to ICON's Project Olympus video.

### 23. The biggest crater in the solar system is on the moon's far side
Status: open
Question: What made the South Pole-Aitken basin, and why do scientists want a piece of it so badly?
What the piece explains: how big the basin is next to things a reader can picture, what kind of impact digs a hole that size, why its age would date the era of giant collisions in the early solar system, what China's Chang'e-6 samples from inside the basin have shown so far, and what Artemis crews at the south pole can add from its rim.
Start with: NASA white paper "Why Artemis Will Focus on the Lunar South Polar Region" (2022), Artemis 3 Science Definition Team report, published Chang'e-6 sample results, NASA Gravity Recovery and Interior Laboratory (GRAIL) findings on the basin.
Overlap: `lunar-south-pole-november-18` gave the basin three sentences as one reason for the landing site. This piece is about the basin itself, so keep the ice and lighting to a line.
Added: 2026-11-21, from `lunar-south-pole-november-18`, which called the basin the largest and oldest in the solar system without explaining how it formed or how its age would be measured.

### 24. How safe is a nuclear reactor next to a moon base
Status: open
Question: NASA wants a fission reactor running about a kilometer from where astronauts live. What keeps the crew, and the launch, safe?
What the piece explains: why a reactor that has never run is only mildly radioactive at launch, how shielding and distance cut the dose at the habitat (the Lunar Reactor-1 solicitation allows 5 rem a year at 1 kilometer), what a "permanent, passive safe state" at the end of its life means, how a reactor differs from the plutonium generators Apollo left on the surface, and what the Kilopower ground test showed about a core that regulates itself.
Start with: NASA Space Power and Reactor Capabilities solicitation (November 2026), DOE-STD-1271, NASA Kilopower/KRUSTY test results, NASA Radioisotope Power Systems safety pages.
Overlap: `lunar-night-power-november-25` explains why a base needs a reactor and how it makes electricity. Keep this one on radiation, shielding and safety, and give the night-power case a sentence. #12 covers natural space radiation, not the reactor's.
Added: 2026-11-25, from `lunar-night-power-november-25`, which gave the 5 rem limit and the no-power-before-landing rule without explaining the safety reasoning behind them.

### 25. How do you dig on a world with one-sixth of Earth's gravity?
Status: open
Question: An oxygen plant, a landing pad or a buried habitat all start with moving tons of soil. Why is that hard on the moon, and what do the machines look like?
What the piece explains: why a light excavator cannot push hard against the ground in low gravity, how counter-rotating bucket drums cancel the digging force, why the soil is loose on top and packed hard a few inches down, what icy regolith does to a digger, and what NASA's ISRU Pilot Excavator (IPEx) and the Break the Ice challenge have shown (10 metric tons moved in five days in a simulated mission, per NASA's May 2025 ISRU progress review).
Start with: NASA Kennedy Swamp Works material on RASSOR and IPEx, NASA Break the Ice Lunar Challenge results, NASA lunar ISRU progress review (Luxembourg Space Resources Week, May 2025), Apollo core-tube and drilling experience.
Overlap: `moon-oxygen-from-regolith-december-2` covers what happens to the soil once it is in the reactor; this piece covers getting it there. #22 covers building with regolith, #20 covers plume damage.
Added: 2026-12-04, from `moon-oxygen-from-regolith-december-2`, which said 10 tons of oxygen means digging 50 tons of soil without explaining how.

### 26. Could a centrifuge on the moon make up for its weak gravity?
Status: open
Question: If one-sixth of Earth's gravity is not enough to protect bone, muscle fibers and blood flow, could astronauts top it up by spinning, in a centrifuge they ride for an hour a day or a rotating habitat?
What the piece explains: how spinning makes artificial gravity and why a short radius means fast spin and dizziness, what the space station's mouse centrifuges showed (1 g in orbit prevented the muscle changes that 1/6 g did not), human short-arm centrifuge studies such as the AGBRESA bed rest campaign (DLR and NASA, 2019), why the moon's own gravity changes the design compared with orbit, and whether anyone has proposed hardware for a lunar base.
Start with: Hayashi et al., Communications Biology (2023), JAXA MARS centrifuge material, DLR/NASA AGBRESA results, NASA Human Research Program artificial gravity work.
Overlap: `partial-gravity-body-december-9` set out what 1/6 g does and does not protect. Keep this one on the engineering and physiology of adding gravity back, and give the partial-gravity findings a sentence.
Added: 2026-12-10, from `partial-gravity-body-december-9`, which showed that several body systems seem to need more than the moon's gravity without asking what could supply the rest.

### 27. How much moon soil it takes to shield a base from radiation
Status: open
Question: NASA has floated piling lunar soil over habitats to block radiation. How thick does that layer have to be, and what does it stop and not stop?
What the piece explains: why regolith stops solar storm protons well but can turn some cosmic rays into secondary showers, the dose on the surface today (the Chang'e 4 measurement), how shielding depth trades against digging effort, lava tubes as natural shelters, and what a moonwalker caught outside would do in a storm.
Start with: NASA Space Radiation Analysis Group, Chang'e 4 LND results (Science Advances, 2020), NASA technical reports on regolith shielding, NOAA S-scale descriptions of EVA risk.
Overlap: `space-radiation-solar-storms-december-16` covers storm physics, warning time and Orion's shelter. Keep this one on the surface and on soil as shielding; #25 covers the digging machines.
Added: 2026-12-19, from `space-radiation-solar-storms-december-16`, which said surface shelters could be covered with soil without saying how much is needed.

### 28. How an atomic clock works, and what it takes to run one on the moon
Status: open
Question: Lunar time is meant to come from atomic clocks on and around the moon. What is ticking inside one, and can it survive there?
What the piece explains: how atoms replace a pendulum (the second is defined by 9,192,631,770 cycles of a cesium transition), why good clocks still drift and why timekeepers average many of them, what NASA's Deep Space Atomic Clock showed in orbit, what a clock on the surface would face (dust, two weeks of cold and dark, the need for steady power), and the trade between putting clocks on the ground and in orbit.
Start with: NASA/JPL Deep Space Atomic Clock results, NIST material on atomic clocks and the definition of the second, NASA lunar time page, White House lunar time memo (April 2024).
Overlap: `moon-time-december-23` covers relativity, why navigation needs a shared time and who decides it. Keep this one on the hardware, and give the 56-microsecond effect a sentence. #9's article covers surviving the lunar night.
Added: 2026-12-23, from `moon-time-december-23`, which said lunar time would come from an ensemble of atomic clocks without explaining how one works or whether it can run on the surface.

## Used

(Move entries here, or mark them in place, once an article has been written.)
