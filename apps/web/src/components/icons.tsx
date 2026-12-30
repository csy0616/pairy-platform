// 픽셀 아이콘: 키링 액정과 같은 한 칸짜리 점으로 그림. # = 칠한 칸, + = 고른 상태에서만 칠하는 칸
//   한 줄이 한 행. 모두 13칸 안에 그리고, 가운데 맞춤은 저절로 됨
import type { SVGProps } from "react";

type P = Omit<SVGProps<SVGSVGElement>, "fill"> & { size?: number; /** 안쪽까지 칠하기 */ solid?: boolean; fill?: string };

function pixels(rows: string[], solid: boolean) {
  const w = Math.max(...rows.map((r) => r.length));
  const [ox, oy] = [Math.floor((13 - w) / 2), Math.floor((13 - rows.length) / 2)];
  let d = "";
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const on = (c: string) => c === "#" || (solid && c === "+");
      if (!on(row[x])) continue;
      const from = x;
      while (on(row[x + 1] ?? " ")) x++;
      d += `M${ox + from} ${oy + y}h${x - from + 1}v1h-${x - from + 1}z`;
    }
  });
  return d;
}
const icon = (art: string, size0 = 24) => {
  const rows = art.split("\n").slice(1, -1).map((r) => r.trimEnd());
  const cut = Math.min(...rows.filter(Boolean).map((r) => r.search(/\S/)));
  const grid = rows.map((r) => r.slice(cut));
  const [line, full] = [pixels(grid, false), pixels(grid, true)];
  return function Icon({ size: want = size0, solid, fill, ...r }: P) {
    // 한 칸이 1px, 1.5px, 2px 로 떨어지게 맞춤 (흐려지지 않게)
    const size = Math.max(2, Math.round(want / 6.5)) * 6.5;
    return (
      <svg width={size} height={size} viewBox="0 0 13 13" shapeRendering="crispEdges" aria-hidden {...r}>
        <path d={solid || (fill && fill !== "none") ? full : line} fill="currentColor" />
      </svg>
    );
  };
};

export const IconHome = icon(`
      #
     #+#
    #+++#
   #+++++#
  #+++++++#
 ##+++++++##
  #+++++++#
  #++###++#
  #++# #++#
  #++# #++#
  ####-####
`.replaceAll("-", " "));
const starArt = icon(`
      #
     #+#
     #+#
#####+++#####
 #+++++++++#
  ##+++++##
   #+++++#
   #++#++#
  #+## ##+#
  ##     ##
`);
export const IconStar = ({ filled, ...r }: P & { filled?: boolean }) => starArt({ ...r, solid: filled });
export const IconHeart = icon(`
  ##   ##
 #++# #++#
#++++#++++#
#+++++++++#
#+++++++++#
 #+++++++#
  #+++++#
   #+++#
    #+#
     #
`);
export const IconUser = icon(`
   ###
  #+++#
  #+++#
  #+++#
   ###

  #####
 #+++++#
#+++++++#
#+++++++#
#########
`);
export const IconUsers = icon(`
  ###   ##
 #+++#    #
 #+++#    #
 #+++#    #
  ###   ##

 #####  ##
#+++++#   #
#+++++#   #
#######  ##
`);
/** 키링 두 개가 맞닿은 모양 */
export const IconMeet = icon(`
  ##     ##
  ##     ##
   #     #
  ###   ###
 #+++# #+++#
#+++++#+++++#
#+++++#+++++#
#+++++#+++++#
 #+++# #+++#
  ###   ###
`);
export const IconNfc = icon(`
        #
     #   #
  #   #  #
   #  #  #
#  #  #  #
   #  #  #
  #   #  #
     #   #
        #
`);
export const IconCard = icon(`
############
#          #
# ###      #
# ### #### #
# ###      #
# ### ###  #
#          #
############
`);
export const IconBell = icon(`
     #
    ###
   #+++#
  #+++++#
  #+++++#
  #+++++#
  #+++++#
 #+++++++#
###########

    ###
`);
export const IconBellRing = icon(`
#    #    #
#   ###   #
   #+++#
  #+++++#
  #+++++#
  #+++++#
 #+++++++#
###########

    ###
`);
export const IconBack = icon(`
     ##
    ##
   ##
  ##
 ##
##
 ##
  ##
   ##
    ##
     ##
`);
export const IconChevron = icon(`
##
 ##
  ##
   ##
  ##
 ##
##
`, 20);
export const IconClose = icon(`
#       #
##     ##
 ##   ##
  ## ##
   ###
  ## ##
 ##   ##
##     ##
#       #
`);
export const IconSend = icon(`
          ##
       ### #
    ###   #
 ###   #  #
#    ##  #
 ## #    #
   #    #
    #   #
     # #
     ##
`);
export const IconCopy = icon(`
#######
#     #
#     #
#   #######
#   #     #
#   #     #
#####     #
    #     #
    #     #
    #######
`, 22);
export const IconLink = icon(`
  ####
 #    #
#   #  #
#   ######
 #  # #   #
  ####  # #
    #  #  #
     #    #
      ####
`, 22);
export const IconChat = icon(`
###########
#+++++++++#
#+++++++++#
#+++++++++#
#+++++++++#
#+++++++++#
###  ######
  # #
  ##
  #
`);
export const IconCamera = icon(`
   #####
   #   #
############
#          #
#    ### # #
#   #+++#  #
#   #+++#  #
#   #+++#  #
#    ###   #
############
`);
export const IconCheck = icon(`
         ##
        ##
       ##
##    ##
 ##  ##
  ####
   ##
`);
export const IconPulse = icon(`
    #
    #
   # #
   # #    #
#### #   ####
      # #
      # #
       #
       #
`);
export const IconPin = icon(`
   #####
  #+++++#
 #+++++++#
 #++###++#
 #++###++#
 #+++++++#
  #+++++#
  #+++++#
   #+++#
    #+#
     #
`);
export const IconPlus = icon(`
    ##
    ##
    ##
    ##
##########
##########
    ##
    ##
    ##
    ##
`);
export const IconMinus = icon(`
##########
##########
`);
export const IconSearch = icon(`
  ####
 #    #
#      #
#      #
#      #
#      #
 #    #
  #####
      ##
       ##
        ##
`);
export const IconPhone = icon(`
###
#  #
#  #
#  #
 #
 #
  #
   ##  ##
     ##  #
     #   #
      ###
`, 22);
export const IconShield = icon(`
     #
  ### ###
 #       #
 #      ##
 #     # #
 # #  #  #
 #  ##   #
  #     #
   #   #
    # #
     #
`);
export const IconClock = icon(`
   #####
  #     #
 #   #   #
#    #    #
#    #    #
#    ###  #
#         #
 #       #
  #     #
   #####
`);
export const IconFoot = icon(`
 ##
####
####   ##
####  ####
####  ####
 ##   ####
      ####
 ##    ##
 ##
       ##
       ##
`);
export const IconTarget = icon(`
   #####
  #     #
 #  ###  #
#  #   #  #
#  # # #  #
#  #   #  #
 #  ###  #
  #     #
   #####
`);
/** 키링 */
export const IconKey = icon(`
   ###
  #   #
  #   #
   ###
    #
 #######
 #+++++#
 #+# #+#
 #+++++#
 #++#++#
 #######
`);
export const IconPalette = icon(`
   #####
  #     #
 # #  #  #
#         #
# #    #  #
#        #
#     ###
 # #  #
  #   #
   ###
`);
export const IconReceipt = icon(`
#########
#       #
# ##### #
#       #
# ##### #
#       #
# ### # #
#       #
# # # # #
## # # ##
`);
export const IconFlip = icon(`
     #
   ###### 
  #  #   #
 #       #
 #       #
#       #
#       #
#   #  #
 ######
    #
`);
export const IconBook = icon(`
 #####  ##### 
#     ##     #
# ### ## ### #
#     ##     #
# ### ## ### #
#     ##     #
#     ##     #
 ###### ######
`.replace(/^ #####  ##### $/m, " ##### #####").replaceAll("##     #", "#     #").replaceAll("## ### #", "# ### #").replace(" ###### ######", "#############"));
export const IconMore = icon(`
##   ##   ##
##   ##   ##
`);
export const IconImage = icon(`
############
#          #
#  ##      #
#  ##    # #
#       # ##
#   #  #   #
#  # ##    #
# #   #    #
##     #   #
############
`);
export const IconFace = icon(`
   #####
  #     #
 #       #
#  #   #  #
#  #   #  #
#         #
# #     # #
 # ##### #
  #     #
   #####
`);

/** 반짝이 */
export const Sparkle = ({ size = 14, className }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 7 7" fill="white" shapeRendering="crispEdges" className={className}>
    <path d="M3 0h1v2h1v1h2v1h-2v1h-1v2h-1v-2h-1v-1h-2v-1h2v-1h1z" />
  </svg>
);

export const IconUndo = icon(`
   #
  ##
 #######
##########
 #######  #
  ##      #
   #      #
         ##
   ######
`);
export const IconTrash = icon(`
    ###
###########
 #       #
 # # # # #
 # # # # #
 # # # # #
 # # # # #
 # # # # #
 #       #
 #########
`);

export const IconAlbum = icon(`
  #########
  #+++++++#
###########
#+++++++++#
#++++++##+#
#++++++##+#
#++#++++++#
#+###+++++#
#+####+#++#
#########+#
###########
`);
export const IconRedo = icon(`
      #
      ##
  #######
 ##########
#  #######
#      ##
#      #
##
  ######
`);
export const IconFront = icon(`
    #
   ###
  #####
 #######
    #
    #

 #######
 #+++++#
 #######
`);
export const IconMirror = icon(`
     # #
    ## ##
   #+# #+#
  #++# #++#
 #+++# #+++#
#++++# #++++#
###### ######
`);
export const IconRear = icon(`
 #######
 #+++++#
 #######

    #
    #
 #######
  #####
   ###
    #
`);
export const IconDots = icon(`
##   ##   ##
##   ##   ##
`);

export const IconPlay = icon(`
  ##
  ####
  ######
  ########
  #########
  ########
  ######
  ####
  ##
`);
export const IconPause = icon(`
  ###  ###
  ###  ###
  ###  ###
  ###  ###
  ###  ###
  ###  ###
  ###  ###
  ###  ###
  ###  ###
`);
export const IconNext = icon(`
  #     ##
  ##    ##
  ###   ##
  ####  ##
  ##### ##
  ####  ##
  ###   ##
  ##    ##
  #     ##
`);
export const IconPrev = icon(`
  ##     #
  ##    ##
  ##   ###
  ##  ####
  ## #####
  ##  ####
  ##   ###
  ##    ##
  ##     #
`);
export const IconRepeat = icon(`
          #
          ##
   ##########
  #       ##
  #       #
  #         #
  #         #
     #       #
    ##       #
   ##########
    ##
     #
`);
export const IconShuffle = icon(`
           #
           ##
  ###    #####
     #  #  ##
      ##   #
      ##   #
     #  #  ##
  ###    #####
           ##
           #
`);
