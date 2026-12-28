/* StudyMeadow: practice for civil engineering courses and for common topics that had none or the wrong set (2026-12-28).
   Before this, "Poisson's ratio" got school ratios, "Bernoulli equation" got differential equations and "Pipe flow" got collisions; soils, surveying and structures had nothing.
   - FOCUS rows (see focus.js) replace a wrong or too broad set, only for practice without answers. The 4th value is the plan they need, so "Friction" in a physics plan stays as it is.
   - TOPIC_WORDS rows (see material.js) match only names that had no material.
   The facts are standard first-course textbook facts. Every number is worked out again in tests/civil.test.js. Once students have answered, only ADD here (see focus.js). */
(function (root) {
const KB = root.KB_EXTRA = root.KB_EXTRA || [];
const SETS = root.CIVIL_SETS = [];
const A = (name, k, mod, desc, t, q) => SETS.push(name) && KB.push({ k, ...(k === 'physics' ? { focus: name } : {}), set: name, re: k === 'physics' ? new RegExp('^focus: ' + name + '$') : new RegExp('^set: ' + name + '$'), mod, desc, t, q });
A('shear and moment diagrams','physics','Statics','How shear force and bending moment change along a beam.',[
["Shear force","The internal force in a beam that acts across its axis.","It jumps at a point load."],
["Bending moment","The internal moment that bends a beam.","Its unit is force times length, such as kN·m."],
["Simply supported beam","A beam held by a pin at one end and a roller at the other.","The moment is zero at both supports."],
["Cantilever beam","A beam fixed at one end and free at the other.","The largest moment is at the fixed end."]],
[["A simply supported beam spans 4 m with a 10 kN load at midspan. What is the maximum bending moment?",["5 kN·m","40 kN·m","10 kN·m","20 kN·m"],2,"M = PL/4 = 10 × 4 / 4."],
["A simply supported beam 6 m long carries 2 kN/m over its whole length. What is each support reaction?",["6 kN","12 kN","3 kN","2 kN"],0,"The total load is 12 kN and the two supports share it equally."],
["What does the slope of the moment diagram equal at any point?",["The beam's deflection","The distributed load","The support reaction","The shear force"],3,"dM/dx = V."],
["The shear force crosses zero at a point inside a beam. What is true of the moment there?",["It must be zero as well","It is a maximum or minimum","It changes its sign there","It equals the applied load"],1,"The slope of the moment diagram is zero where V = 0."]]);
A('centroids and area moments of inertia','physics','Statics','Where the center of a shape is, and how its area resists bending.',[
["Centroid","The geometric center of an area.","For a rectangle it is where the diagonals cross."],
["Area moment of inertia","A measure of how an area is spread out from an axis.","Also called the second moment of area."],
["Parallel axis theorem","I = Ic + Ad², which moves a moment of inertia to a parallel axis.","d is the distance between the axes."],
["Composite area","A shape split into simple parts whose centroids are known.","Holes count as negative area."]],
[["A rectangle is 2 cm wide and 6 cm tall. What is I about the horizontal axis through its centroid?",["12 cm⁴","36 cm⁴","72 cm⁴","4 cm⁴"],1,"I = bh³/12 = 2 × 216 / 12."],
["How far above its base is the centroid of a triangle of height h?",["h/2","2h/3","h/4","h/3"],3,"The wider part near the base pulls it down."],
["The height of a rectangular section doubles and its width stays the same. What happens to I?",["It becomes 8 times larger","It becomes 2 times larger","It becomes 4 times larger","It becomes 16 times larger"],0,"I depends on h³."],
["A hole is cut in a plate. How is it treated when finding the centroid?",["As an area counted twice","It is always ignored","As a negative area","As a separate plate"],2,"Subtract its area and its area moment."]]);
A('axial strain and poisson\'s ratio','physics','Mechanics of materials','How bars stretch, get thinner and expand with heat.',[
["Axial strain","Change in length divided by original length.","It has no unit."],
["Poisson's ratio","The negative of lateral strain divided by axial strain.","About 0.3 for steel."],
["Axial deformation","δ = PL/(AE), the change in length of a bar under a steady load.","It holds in the elastic range."],
["Thermal strain","The strain αΔT caused by a temperature change.","Blocking it creates stress."]],
[["A bar has an axial strain of 0.0010 and a lateral strain of −0.0003. What is Poisson's ratio?",["3.3","0.7","0.3","0.0013"],2,"ν = −(−0.0003)/0.0010."],
["A bar is pulled along its length. What happens to its width?",["It gets smaller","It gets larger","It stays the same","It doubles"],0,"Most materials get thinner when stretched."],
["A steel beam is 10 m long with α = 12 × 10⁻⁶ per °C. How much longer is it after warming by 50 °C?",["0.6 mm","60 mm","12 mm","6 mm"],3,"δ = αLΔT = 0.006 m."],
["A bar that is free to expand is heated evenly. How much thermal stress does it have?",["As much as its yield strength","None at all","αΔT times its length","Half of the fixed-end value"],1,"Stress appears only when the expansion is blocked."]]);
A('transverse shear in beams','physics','Mechanics of materials','Shear stress inside a beam that carries loads across its axis.',[
["Transverse shear stress","The shear stress in a beam from the shear force V.","τ = VQ/(Ib)."],
["Neutral axis","The line in a section where bending stress is zero.","It passes through the centroid."],
["First moment of area Q","The area beyond a level times the distance of its centroid to the neutral axis.","It is largest at the neutral axis."],
["Average shear stress","The shear force divided by the area, V/A.","The real peak is higher."]],
[["Where is transverse shear stress largest in a rectangular beam?",["At the top surface","At the neutral axis","At the bottom surface","It is the same everywhere"],1,"Q is largest there."],
["What is the transverse shear stress at the top surface of a beam?",["Zero","The maximum value","Half the maximum","Equal to V/A"],0,"No area lies beyond the surface, so Q = 0."],
["A rectangular beam has V = 12 kN and A = 6000 mm². What is the maximum shear stress?",["2 MPa","4 MPa","6 MPa","3 MPa"],3,"For a rectangle τmax = 1.5V/A = 1.5 × 2."],
["In τ = VQ/(Ib), what is b?",["The beam's full length","The depth of the section","The width at that level","The bending moment"],2,"A narrow web therefore has high shear stress."]]);
A('pipe flow and reynolds number','physics','Fluid mechanics','Flow in pipes: laminar or turbulent, and how energy is lost.',[
["Reynolds number","Re = VD/ν, which compares inertia with viscosity.","It has no unit."],
["Laminar flow","Smooth flow in layers.","In a pipe, Re below about 2,000."],
["Turbulent flow","Irregular, mixing flow.","In a pipe, Re above about 4,000."],
["Head loss","The energy per unit weight that a flow loses to friction.","The Darcy-Weisbach equation gives it."]],
[["Water (ν = 1 × 10⁻⁶ m²/s) moves at 1 m/s in a pipe 0.02 m wide. What is the Reynolds number?",["200","2,000","20,000","200,000"],2,"Re = 1 × 0.02 / 10⁻⁶."],
["A pipe flow has Re = 900. What kind of flow is it?",["Laminar","Turbulent","Supercritical","Transitional"],0,"It is well below about 2,000."],
["A pipe has a flow area of 0.01 m² and an average velocity of 3 m/s. What is the flow rate?",["0.3 m³/s","3.01 m³/s","0.0033 m³/s","0.03 m³/s"],3,"Q = AV = 0.01 × 3."],
["The velocity in a pipe doubles and the friction factor stays the same. What happens to the friction head loss?",["It doubles as well","It becomes 4 times larger","It stays the same","It becomes 8 times larger"],1,"Head loss depends on V² in the Darcy-Weisbach equation."]]);
A('open channel flow','physics','Fluid mechanics','Water with a free surface, as in rivers, canals and gutters.',[
["Open channel flow","Flow with a free surface open to the air.","Gravity drives it."],
["Hydraulic radius","Flow area divided by wetted perimeter.","The free surface is not part of the perimeter."],
["Manning's equation","An equation that gives the velocity of uniform flow from roughness, slope and hydraulic radius.","n is the roughness."],
["Froude number","The ratio of flow speed to the speed of a small surface wave.","It equals 1 at critical flow."]],
[["A rectangular channel is 3 m wide with water 1 m deep. What is its hydraulic radius?",["0.6 m","0.75 m","1 m","0.375 m"],0,"A/P = 3/(3 + 1 + 1)."],
["The Froude number of a flow is 0.4. What is the flow called?",["Critical","Supercritical","Laminar","Subcritical"],3,"Fr below 1 is slow, deep flow."],
["A channel gets rougher and nothing else changes. What does Manning's equation say about velocity?",["It goes up","It goes down","It stays the same","It becomes zero"],1,"Velocity is proportional to 1/n."],
["What drives the flow in an open channel?",["A pump at the inlet","Surface tension","Gravity along the slope","Air pressure differences"],2,"The free surface is at air pressure everywhere."]]);
A('soil classification','physics','Soil mechanics','Sorting soils by grain size and by how they behave when wet.',[
["Sieve analysis","A test that finds grain sizes by shaking soil through screens.","It is used for sand and gravel."],
["Liquid limit","The water content at which soil starts to flow like a liquid.","One of the Atterberg limits."],
["Plastic limit","The water content at which a rolled soil thread starts to crumble.","The other main Atterberg limit."],
["Plasticity index","Liquid limit minus plastic limit.","A high value means a plastic clay."]],
[["A clay has a liquid limit of 45 and a plastic limit of 20. What is its plasticity index?",["65","25","2.25","20"],1,"PI = LL − PL."],
["Which soil has the smallest grains?",["Silt","Sand","Gravel","Clay"],3,"Clay grains are finer than about 0.002 mm."],
["Which sieve separates coarse-grained from fine-grained soil in the Unified system?",["No. 200","No. 4","No. 10","No. 40"],0,"Its openings are 0.075 mm."],
["What does the symbol GW mean in the Unified system?",["Glacial wet soil","Gray weathered clay","Well-graded gravel","Ground water level"],2,"G is gravel and W is well graded."]]);
A('effective stress','physics','Soil mechanics','The stress carried by soil grains, after water pressure is taken off.',[
["Total stress","The full weight above a point per unit area, soil and water together.","Symbol σ."],
["Pore water pressure","The pressure of the water between soil grains.","Symbol u."],
["Effective stress","Total stress minus pore water pressure.","It controls strength and settlement."],
["Water table","The level where pore water pressure equals air pressure.","Below it, soil is saturated."]],
[["Total stress is 100 kPa and pore water pressure is 30 kPa. What is the effective stress?",["130 kPa","30 kPa","70 kPa","100 kPa"],2,"σ′ = σ − u."],
["What is the pore water pressure 5 m below a still water table (9.81 kN/m³)?",["About 49 kPa","About 5 kPa","About 98 kPa","About 15 kPa"],0,"u = 9.81 × 5."],
["The water table rises to the ground surface. What happens to effective stress in the soil?",["It goes up","It doubles","It stays the same","It goes down"],3,"Pore water pressure rises more than total stress does."],
["Who introduced the effective stress principle?",["Henry Darcy","Karl Terzaghi","Osborne Reynolds","Robert Hooke"],1,"He is often called the father of soil mechanics."]]);
A('soil compaction','physics','Soil mechanics','Making soil denser with rollers and rammers before building on it.',[
["Compaction","Making soil denser by pressing air out of it.","It is done quickly with machines."],
["Proctor test","A lab test that finds the best water content for compaction.","It gives a curve of density against water content."],
["Optimum water content","The water content that gives the highest dry density.","Drier or wetter soil compacts less."],
["Relative compaction","Field dry density divided by the lab maximum.","Often 95% is required."]],
[["What is pushed out of soil during compaction?",["Mostly water","Mostly air","Mostly clay","Mostly salt"],1,"Pushing water out slowly is consolidation."],
["Field dry density is 1.90 g/cm³ and the lab maximum is 2.00 g/cm³. What is the relative compaction?",["105%","90%","95%","85%"],2,"1.90 / 2.00."],
["What does the peak of a Proctor curve show?",["Maximum dry density","The liquid limit","The lowest strength","Total saturation"],0,"It is reached at the optimum water content."],
["Why is soil under a road compacted?",["To add nutrients to it","To make it drain slower","To raise the water table","To reduce later settlement"],3,"Dense soil is also stronger."]]);
A('soil permeability and seepage','physics','Soil mechanics','How easily water moves through soil.',[
["Permeability","How easily water flows through a soil.","Also called hydraulic conductivity, k."],
["Darcy's law","q = kiA, the flow through soil.","It holds for slow flow."],
["Hydraulic gradient","Head loss divided by the length of the flow path.","Symbol i, with no unit."],
["Seepage","Slow flow of water through soil, for example under a dam.","Flow nets are used to study it."]],
[["Which soil lets water through most easily?",["Clay","Silt","Fine sand","Clean gravel"],3,"It has the largest pores."],
["Head drops 2 m over a flow path of 10 m. What is the hydraulic gradient?",["0.2","5","20","0.02"],0,"i = head loss / length = 2/10."],
["The hydraulic gradient doubles. What does Darcy's law say about the flow?",["It is cut in half","It stays the same","It doubles","It becomes 4 times larger"],2,"q is proportional to i."],
["What are common units for hydraulic conductivity?",["kN/m³","cm/s","kPa","m²/kg"],1,"It has the units of a velocity."]]);
A('consolidation of clay','physics','Soil mechanics','Slow settlement as water leaves loaded clay.',[
["Consolidation","Slow settlement as water is squeezed out of loaded clay.","It can take years."],
["Excess pore pressure","Extra water pressure right after a load is placed on clay.","It fades as water drains."],
["Overconsolidated clay","Clay that once carried more effective stress than it does now.","It settles less when loaded."],
["Drainage path","The longest distance water travels to leave a clay layer.","Half the thickness if both sides drain."]],
[["Which soil takes the longest to consolidate?",["Gravel","Coarse sand","Clay","Fine sand"],2,"Water leaves it very slowly."],
["Right after a load is placed on saturated clay, what carries the added load?",["The pore water","The soil grains","The air in the pores","The bedrock"],0,"The load moves to the grains as the water drains."],
["A clay layer can drain from both sides instead of one. How does its consolidation time change?",["It doubles","It is cut in half","It does not change","It drops to one quarter"],3,"Time depends on the square of the drainage path."],
["What makes clay overconsolidated?",["Too much water added to it","A larger load in the past","A very recent building load","A high salt content"],1,"Melted ice sheets and eroded soil are examples."]]);
A('shear strength of soil','physics','Soil mechanics','How much sliding stress a soil can take before it fails.',[
["Shear strength","The largest shear stress a soil can carry.","Slopes and footings depend on it."],
["Cohesion","The part of soil strength that does not depend on normal stress.","Symbol c."],
["Friction angle","The angle that shows how strength grows with normal stress.","Symbol φ."],
["Triaxial test","A lab test that squeezes a soil cylinder under controlled pressure.","It gives c and φ."]],
[["c = 10 kPa, φ = 45° and the effective normal stress is 100 kPa. What is the shear strength?",["55 kPa","100 kPa","90 kPa","110 kPa"],3,"τ = c + σ′ tan φ = 10 + 100 × 1."],
["What is the cohesion of dry, clean sand?",["Very high","About zero","Equal to its weight","Equal to φ"],1,"Its strength comes from friction."],
["Which test measures the shear strength of soil?",["Direct shear test","Slump test","Proctor test","Sieve analysis"],0,"The triaxial test is another."],
["Pore water pressure rises in a slope. What happens to its shear strength?",["It rises","It doubles","It falls","It stays the same"],2,"Effective stress goes down. Landslides often follow heavy rain."]]);
A('leveling and contours','physics','Surveying','Measuring heights and drawing them on a map.',[
["Benchmark","A fixed point of known elevation.","Leveling starts from one."],
["Backsight","A rod reading taken on a point of known elevation.","It is added to get the height of the instrument."],
["Foresight","A rod reading taken on a point whose elevation is wanted.","It is subtracted."],
["Contour line","A line on a map that joins points of equal elevation.","Two of them never cross on normal ground."]],
[["A benchmark is at 100.00 m and the backsight is 1.50 m. What is the height of the instrument?",["101.50 m","98.50 m","100.00 m","150.00 m"],0,"HI = elevation + backsight."],
["The height of the instrument is 101.50 m and the foresight is 2.30 m. What is the elevation of the point?",["103.80 m","101.50 m","99.20 m","97.70 m"],2,"Elevation = HI − foresight."],
["Contour lines on a map are very close together. What is the ground like?",["Flat","Under water","Swampy","Steep"],3,"The elevation changes over a short distance."],
["The contour interval is 5 m. You cross 4 lines going straight uphill. What is the height difference between the first and the fourth line?",["20 m","15 m","5 m","10 m"],1,"There are 3 intervals between line 1 and line 4."]]);
A('traverse and bearings','physics','Surveying','Directions and distances around a surveyed loop.',[
["Traverse","A chain of connected survey lines with measured lengths and directions.","A closed one ends where it began."],
["Azimuth","A direction measured clockwise from north, from 0° to 360°.","East is 90°."],
["Bearing","A direction given as an angle of up to 90° from north or south.","For example N 30° E."],
["Latitude of a line","Its north-south part: length times the cosine of the azimuth.","The east-west part is the departure."]],
[["What do the interior angles of a closed five-sided traverse add up to?",["360°","720°","540°","900°"],2,"(n − 2) × 180°."],
["A line has a bearing of S 40° E. What is its azimuth?",["140°","40°","220°","130°"],0,"180° − 40°."],
["A line is 100 m long with an azimuth of 60°. What is its latitude (north-south part)?",["86.6 m","60 m","100 m","50 m"],3,"100 × cos 60°."],
["In a perfect closed traverse, what do all latitudes add up to?",["The perimeter","Zero","360","The enclosed area"],1,"You end at the point where you began."]]);
A('highway curves','physics','Transportation engineering','Horizontal and vertical curves that join straight pieces of road.',[
["Horizontal curve","A curve that joins two straight roads that change direction.","Often part of a circle."],
["Vertical curve","A curve that joins two grades.","Usually a parabola."],
["Superelevation","The banking of a road in a curve.","It helps to hold vehicles on the curve."],
["Grade","Rise divided by horizontal distance, in percent.","Downhill grades are negative."]],
[["A circular curve has R = 300 m and Δ = 90°. What is the tangent length T = R tan(Δ/2)?",["150 m","300 m","424 m","600 m"],1,"tan 45° = 1."],
["A road climbs at a 3% grade for 200 m of horizontal distance. How much height does it gain?",["3 m","60 m","0.6 m","6 m"],3,"0.03 × 200."],
["What shape is normally used for vertical curves?",["Parabola","Circle","Spiral","Hyperbola"],0,"The grade then changes at a steady rate."],
["Why is a road banked in a curve?",["To drain water to the inside only","To shorten the total road length","To help balance the outward push","To make drivers slow down"],2,"Part of the sideways force comes from the banking."]]);
A('stopping sight distance','physics','Transportation engineering','The road a driver must see ahead to stop in time.',[
["Stopping sight distance","The distance a driver needs to see a hazard and stop.","It is reaction distance plus braking distance."],
["Reaction distance","The distance covered before the brakes are pressed.","Speed times reaction time."],
["Braking distance","The distance covered while the brakes slow the car.","It grows with the square of the speed."],
["Design speed","The speed used to choose a road's curves and sight distances.","A higher one needs gentler curves."]],
[["A car moves at 20 m/s and the reaction time is 2.5 s. What is the reaction distance?",["8 m","25 m","50 m","100 m"],2,"Speed times time: 20 × 2.5."],
["A car's speed doubles. What happens to its braking distance?",["It becomes 4 times larger","It doubles","It stays the same","It becomes 8 times larger"],0,"It depends on v²."],
["How does a downhill grade change stopping distance?",["Makes it shorter","Has no effect on it","Only changes reaction time","Makes it longer"],3,"Gravity works against the brakes."],
["Which two parts add up to stopping sight distance?",["Length and width","Reaction and braking","Passing and merging","Grade and curvature"],1,"First the driver reacts, then the car slows down."]]);
A('concrete mix design','physics','Civil engineering materials','What concrete is made of, and what makes it strong.',[
["Water-cement ratio","Mass of water divided by mass of cement.","A lower ratio gives stronger concrete."],
["Hydration","The chemical reaction of cement with water that hardens concrete.","It gives off heat."],
["Slump test","A field test of how easily fresh concrete flows.","It uses a metal cone."],
["Aggregate","The sand and gravel or crushed stone in concrete.","It fills most of the volume."]],
[["A mix has 200 kg of water and 400 kg of cement. What is the water-cement ratio?",["0.5","2.0","0.33","0.67"],0,"Water divided by cement: 200/400."],
["The water-cement ratio goes up and nothing else changes. What happens to strength?",["It goes up","It goes down","It does not change","It doubles"],1,"Extra water leaves pores behind."],
["At what age is concrete strength normally tested for design?",["1 day","7 hours","365 days","28 days"],3,"By then most of the strength is reached."],
["Why is new concrete kept moist?",["To make its color darker","To wash out the cement","So the cement keeps reacting","To make it lighter in weight"],2,"This is called curing."]]);
A('structural loads and determinacy','physics','Structural analysis','What a structure carries, and when statics alone can solve it.',[
["Dead load","The permanent weight of the structure and fixed parts.","Floors, beams and roofing."],
["Live load","Loads that come and go, such as people and furniture.","Building codes list them by use."],
["Tributary area","The floor area whose load a beam or column carries.","Usually halfway to the next support."],
["Statically determinate","Solvable with the equations of equilibrium alone.","A simply supported beam is one."]],
[["Which of these is a live load?",["The roof's own weight","A concrete floor slab","The steel columns","People in a room"],3,"It can come and go."],
["Dead load is 10 kN and live load is 5 kN. What is the factored load 1.2D + 1.6L?",["15 kN","20 kN","18 kN","24 kN"],1,"1.2 × 10 + 1.6 × 5 = 12 + 8."],
["Beams are 3 m apart and carry a floor load of 4 kN/m². What line load does an inner beam carry?",["12 kN/m","1.33 kN/m","7 kN/m","6 kN/m"],0,"4 kN/m² times a tributary width of 3 m."],
["How many equations of equilibrium does a flat (2D) rigid body give?",["Two","Six","Three","Four"],2,"ΣFx = 0, ΣFy = 0 and ΣM = 0."]]);
A('influence lines','physics','Structural analysis','How the effect at one point changes as a load moves across.',[
["Influence line","A graph of one reaction, shear or moment as a unit load moves along a structure.","It is made for one chosen point."],
["Unit load","A load of 1 used to draw influence lines.","Real loads scale the result."],
["Moving load","A load that changes position, such as a truck on a bridge.","Influence lines find its worst position."],
["Ordinate","The height of a graph at a point.","Multiply it by the load to get the effect."]],
[["What is an influence line used for?",["Loads that move","The weight of paint","Soil settlement","Heat flow in walls"],0,"Bridges are the classic case."],
["For the left reaction of a simply supported beam, what is the ordinate when the unit load is at the left support?",["0","0.5","1","2"],2,"That support carries the whole load."],
["What is the peak of the influence line for midspan moment on an 8 m simply supported beam?",["8 m","4 m","1 m","2 m"],3,"It is L/4."],
["An ordinate is 0.5 and a 40 kN wheel stands there. What is the effect?",["80 kN","20 kN","40.5 kN","8 kN"],1,"Multiply the load by the ordinate."]]);
A('ad-as model','history','Macroeconomics','How total spending and total output set the price level and real GDP.',[
["Aggregate demand","Total spending on an economy's goods and services at each price level.","C + I + G + net exports."],
["Short-run aggregate supply","Total output firms produce at each price level while some costs are fixed.","It slopes up."],
["Long-run aggregate supply","Output at full employment, whatever the price level.","It is a vertical line."],
["Stagflation","Falling output together with rising prices.","A negative supply shock can cause it."]],
[["Government spending rises. What happens first in the AD-AS model?",["AS shifts left","AD shifts left","AD shifts right","LRAS shifts left"],2,"Government spending is part of aggregate demand."],
["What shape is the long-run aggregate supply curve?",["Vertical","Horizontal","Downward sloping","U-shaped"],0,"Full-employment output does not depend on the price level."],
["Oil prices jump. What happens to output and the price level in the short run?",["Both of them rise","Both of them fall","Output rises, prices fall","Output falls, prices rise"],3,"Short-run aggregate supply shifts left."],
["Real GDP is below full-employment output. What is this gap called?",["Inflationary","Recessionary","Trade","Budget"],1,"Unemployment is above its natural rate."]]);
A('laplace transforms','math','Differential equations','Turning differential equations into algebra.',[
["Laplace transform","An integral that turns a function of t into a function of s.","F(s) = ∫ e^(−st) f(t) dt from 0 to infinity."],
["Inverse Laplace transform","The step back from F(s) to f(t).","Tables and partial fractions are used."],
["Linearity","The transform of a sum is the sum of the transforms.","Constants factor out."],
["Transform of a derivative","L{f′} = sF(s) − f(0).","This is how initial values enter."]],
[["What is the Laplace transform of 1?",["s","1/s","1/s²","0"],1,"The integral of e^(−st) from 0 to infinity is 1/s."],
["What is the Laplace transform of e^(3t)?",["1/(s + 3)","3/s","s/(s² + 9)","1/(s − 3)"],3,"In general it is 1/(s − a)."],
["y(0) = 2. What is the Laplace transform of y′?",["sY − 2","sY + 2","2Y","Y/s"],0,"L{y′} = sY − y(0)."],
["Why are Laplace transforms used on differential equations?",["They remove the unknown","They make graphs smoother","They turn them into algebra","They avoid initial values"],2,"Solve for Y(s), then transform back."]]);
/* wrong or too broad sets, only for practice without answers */
const ENG = /engineer|statics|dynamics|mechanics|material|structur|fluid|hydraul|soil|geotech|civil/i, F = root.FOCUS = root.FOCUS || [], NEW = "newton|\\bforces?\\b";
F.push(
  ['ratios and proportions', /poisson/i, "#axial strain and poisson's ratio", ENG],
  ['differential equation', /^(the )?bernoulli('?s)?( equation| principle)?$/i, '=^fluid flow', /fluid|hydraul|physic|engineer|mechanics/i],
  ['momentum|impulse', /reynolds|pipe flow|laminar|turbulent/i, '#pipe flow and reynolds number', ENG],
  ['momentum|impulse', /open.channel/i, '#open channel flow', ENG],
  [NEW, /^(the )?moments? of (a )?forces?$/i, '=^moments, couples', ENG],
  [NEW, /^(area )?moments? of inertia$/i, '#centroids and area moments of inertia', /statics|mechanics of materials|strength of materials|structur|civil/i],
  ['center of mass', /centroid/i, '#centroids and area moments of inertia', ENG],
  ['agriculture', /shear strength/i, '#shear strength of soil', ENG]);
/* names that had no material */
const W = [], add = (re, to, plan) => ['other', 'eng', 'physics', 'earth'].forEach(k => W.push(plan ? [k, re, to, plan] : [k, re, to])), SOIL = /soil|geotech|civil|foundation/i, SURV = /survey|geomatic|civil|transport|highway/i;
add(/^couples$/i, '=^moments, couples', ENG); add(/^trusses$/i, '=^trusses, frames', ENG); add(/^vibrations?$/i, '=^mechanical vibrations', ENG); add(/^combined loadings?$/i, '=^combined loading', ENG);
add(/^shear (force )?(and|&) (bending )?moment( diagrams?)?$|^bending moment diagrams?$|^shear (force )?diagrams?$/i, '#shear and moment diagrams');
add(/^transverse shear( stress)?$/i, '#transverse shear in beams');
add(/^soil classification( systems?)?$|^atterberg limits$/i, '#soil classification'); add(/^effective stress$/i, '#effective stress', SOIL); add(/^(soil )?compaction$/i, '#soil compaction', SOIL); add(/^((soil )?permeability( (and|&) seepage)?|seepage)$/i, '#soil permeability and seepage', SOIL); add(/^(soil |clay )?consolidation( (and|&) settlement)?$/i, '#consolidation of clay', SOIL);
add(/^(differential )?level(l)?ing$|^contour (maps?|lines?)$|^topographic surveying$/i, '#leveling and contours', SURV); add(/^travers(e|es|ing)( computations?| adjustments?| surveys?)?$|^bearings (and|&) azimuths$|^azimuths (and|&) bearings$/i, '#traverse and bearings', SURV);
add(/^(horizontal|vertical|highway)( (and|&) (horizontal|vertical))? curves?$|^highway design$/i, '#highway curves', SURV); add(/^stopping sight distances?$/i, '#stopping sight distance');
add(/^concrete( mix(ture)?( design)?)?$|^aggregates$/i, '#concrete mix design', /civil|material|construct|concrete/i);
add(/^(load types|types of loads|structural loads|loads on structures|(statically )?determinate structures|(static )?determinacy)$/i, '#structural loads and determinacy', /structur|civil|engineer/i); add(/^influence lines?$/i, '#influence lines');
root.TOPIC_WORDS = W.concat(root.TOPIC_WORDS || []);
Object.assign(root.TOPIC_MATERIAL || {}, { ec_adas: '=set: ad-as model', ecd_aggdemand: '=set: ad-as model', ecd_srlr: '=set: ad-as model', ml_laplace: '=set: laplace transforms', m_laplace: '=set: laplace transforms' });
})(typeof window !== 'undefined' ? window : globalThis);
