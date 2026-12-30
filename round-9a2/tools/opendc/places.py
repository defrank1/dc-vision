"""The places district.py can draw. box: E,N in meters, Maryland State Plane. routes: read on Metro's page for each stop. transit: rows and entrances read off the District's 2025 aerial photo.
Metro entrances and Bikeshare rows are the only things placed by hand; everything else comes from the District's records for the box."""
import math, transit, wisconsin_lanes, capitolhill_lanes
none=lambda:[]; at=lambda e,n:(e-399000,138000-n); lift=lambda e,n,yaw:['lift',round(e-399000,3),.16,round(138000-n,3),yaw,1,1,[0]*4,'']
NB='D80>Friendship Heights,D82>Friendship Heights'; SB='D80>Union Station,D82>Foggy Bottom'
WISC={1002478:NB,1002465:NB,1002501:NB,1002529:SB,1003486:SB+',C51>U St-Anacostia,C61>Brookland,D90>Mass. Av',1002442:SB+',C51>U St-Anacostia,C61>Brookland,C85>Foggy Bottom,C87>Silver Spring',1002492:'C81>Sibley Hospital,C85>Foggy Bottom,C87>Silver Spring',1002498:'C51>U St-Anacostia,C61>Brookland,C81>Fort Totten,C85>Pinehurst Cir,D90>Mass. Av',1002438:'C81>Military Rd,D90>Mass. Av',1002427:'C81>Military Rd,D90>Mass. Av'}

def wisconsin():
    # In shade, so by rule: the row at Wisconsin and Albemarle. Guessed: which escalator goes up, where the name post stands, which way the lift faces.
    # The west entrance, inside the building across Wisconsin Avenue, can't be seen from above and is left out.
    P=transit.bikeshare(*at(393047.9,142439.1),math.pi/2,13,True,0)+transit.bikeshare(*at(393026.3,142035.6),math.pi,19,False,1)+transit.bikeshare(*at(393118.7,142193),1.14,14,False,1)+[lift(393128.2,142247.2,.35)]
    return [transit.entrance(*at(393118.9,142245.1),math.pi/2,.8,station='Tenleytown-AU',exit='Albemarle St',kind='open',style='open',w=4.4,len=9.4,n=2,lanes='du',lines='R',st='R',pyl=[-4.9,1.2])],P
# Bus flags in the four places below carry only what Metro's page for that stop said on 30 December 2026. Stops missing here could not be read that day and show their name alone.
CC,N_,S_='D70>Connecticut Av','D70>Chevy Chase Cir,C87>Silver Spring,D72>Van Ness','D70>Connecticut Av'
CHEVY={1002741:'C83>Friendship Heights',1002702:'D70>Chevy Chase Cir',1002721:'D70>Chevy Chase Cir',1002743:CC,1002708:CC,1002754:CC,1002730:'C83>Barnaby Woods-Friendship Hts',1002740:'C83>Barnaby Woods-Friendship Hts'}
CLEVE={1002210:'D70>Chevy Chase Cir',1002271:'C87>Silver Spring-Tenleytown,D70>Connecticut Av,D72>Connecticut Av-Mt Pleasant',1002296:'C87>Silver Spring-Tenleytown,D70>Connecticut Av,D72>Connecticut Av-Mt Pleasant',1002231:'C61>Brookland-Tenleytown',1002235:CC,1002221:CC,1002285:N_,1002240:N_,1002216:'C61>Brookland-Tenleytown,C87>Silver Spring-Tenleytown,D72>Connecticut Av-Mt Pleasant',1002217:'C61>Brookland-Tenleytown,C87>Silver Spring-Tenleytown,D72>Connecticut Av-Mt Pleasant'}
HILL={1000683:'D10>Pennsylvania Av',1003975:'C55>Union Station,D1X>Archives,D10>Foggy Bottom',1000664:'C53>U St-Congress Hts',1000656:'C53>U St-Congress Hts',1000654:"C55>L'Enfant Plaza,D1X>Naylor Rd,D10>Southern Av",1000673:"C55>L'Enfant Plaza,D10>Southern Av",1000640:"C53>U St-Congress Hts,C55>Union Station-L'Enfant Plaza",1000620:"C53>U St-Congress Hts,C55>Union Station-L'Enfant Plaza"}
canopy=dict(kind='canopy',style='canopy',lines='R',st='R')
def chevychase():      # the row stands in the building's shade, so its exact spot is by rule: against the wall, at the published point
    return [],transit.bikeshare(*at(393487.2,144073.2),-1.14,19)
def cleveland():       # two glass canopies on Connecticut Avenue, both open to the south; lift and dock row read off the photo
    M=[transit.entrance(*at(394885.4,140915.5),.42,station='Cleveland Park',exit='West',w=4.4,len=14,n=2,lanes='du',can=[4.5,19,7.5,0,5.4,5.3,4.2],pyl=[3.2,9],**canopy),transit.entrance(*at(394926.5,140895.8),.40,station='Cleveland Park',exit='East',w=4.4,len=14,n=2,lanes='du',can=[4.5,19,8,0,5.4,5.3,4.2],pyl=[-3.9,8],**canopy)]
    return M,[lift(394935,140878,.4)]+transit.bikeshare(*at(394939.2,140869.9),-1.125,13)
def capitolhill():     # entrance as Open DC measured it
    M=[transit.entrance(*at(400369,135152.8),math.atan2(.88,.47),station='Eastern Market',exit='Pennsylvania Ave and 7th St',w=6.2,len=14,n=3,lanes='ddu',can=[5.5,23.2,12.5,-1,6.2,6,4.5],pyl=[5.5,5.5],kind='canopy',style='canopy',lines='OSB',st='OBS')]
    return M,[lift(400343.7,135157,1.08)]+transit.bikeshare(*at(400405.7,135142.4),-.49,29)
def woodley():         # 27th and Woodley is under trees beside a building site and is left out; the lift is under a cherry tree, so its place is the District's record
    M=[transit.entrance(*at(395459.6,139623),math.atan2(.41,.91),station='Woodley Park-Zoo',exit='Connecticut Ave and 24th St',name='Woodley Park-Zoo/|Adams Morgan Station',pn=['Woodley Park-Zoo/','Adams Morgan Station'],w=6.4,len=14,n=3,lanes='ddu',can=[4.7,19,11.5,-.3,5.9,5.6,4.4],pyl=[6.4,5.8],**canopy)]
    return M,[lift(395414.2,139731.3,.42)]+transit.bikeshare(*at(395660.4,139523.9),-.1,19)+transit.bikeshare(*at(395504.7,139503.7),-3.09,23,False,0)
# hide: Metro canopies and lifts that the map drew as buildings (map tile, number in it); the real thing is drawn in their place
WOOD={1001843:'C51>Anacostia,C53>Congress Heights',1001826:CC,1001890:"D70>Chevy Chase Cir",1001846:'C51>Tenleytown,C53>Woodley Park',1001976:'D70>Chevy Chase Cir',1001979:CC,1001858:'D70>Chevy Chase Cir',1001913:CC,1001877:CC,1001840:'C51>U St-Anacostia',1001875:'C53>U St-Congress Hts'}
PLACES=dict(
 wisconsin=dict(hide=[['262_94', 833]],box=(392850,141900,393350,142600),quad='NW',routes=WISC,transit=wisconsin,lanes=wisconsin_lanes.all_),
 chevychase=dict(box=(393150,143850,393650,144550),quad='NW',routes=CHEVY,transit=chevychase,lanes=none),
 cleveland=dict(hide=[['263_93', 1305], ['263_93', 608], ['263_93', 761]],box=(394650,140700,395150,141400),quad='NW',routes=CLEVE,transit=cleveland,lanes=none),
 capitolhill=dict(hide=[['266_90', 3327]],box=(400050,134900,400650,135450),quad='SE',routes=HILL,transit=capitolhill,lanes=capitolhill_lanes.all_),
 woodley=dict(hide=[['263_93', 1035]],box=(395200,139400,395700,140000),quad='NW',routes=WOOD,transit=woodley,lanes=none))
