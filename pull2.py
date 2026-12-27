import sys,json;sys.path.insert(0,'.')
import pull
pull.J.update(road2=("Planimetrics_2023/MapServer/10",["DESCRIPTION"],True,500),walk=("Planimetrics_2023/MapServer/11",["DESCRIPTION"],True,500),strees=("Urban_Tree_Canopy/MapServer/23",["CMMN_NM","MAX_CROWN_HEIGHT","CROWN_AREA","DBH","TBOX_STAT"],True,1000))
for n in sys.argv[1:]: pull.run(n)
