# Revancha gameplay QA

Bot plays as the user, 18 matches at three stadiums, plus AI-only matches and scripted scenarios.

| Metric | Value | Target | Result |
|---|---|---|---|
| goalsPerMatch | 4.5 | 2 to 6 | pass |
| shotsPerMatch | 9.2 | 8 to 24 | pass |
| onTargetRate | 0.79 | 0.35 to 0.85 | pass |
| passCompletion | 0.91 | 0.65 to 0.93 | pass |
| botPossession | 0.60 | 0.35 to 0.68 | pass |
| bunchingNearBall | 2.0 | 0 to 4 | pass |
| stuckBalls | 0.0 | 0 to 0 | pass |
| autoSwitchesPerMinute | 4.7 | 0 to 10 | pass |
| restartsPerMatch | 1.4 | 0 to 14 | pass |
| secondsToFirstShot | 16.2 | 0 to 25 | pass |
| msPerStep | 0.03 | 0 to 0.6 | pass |

## Scenarios

- pass · kickoffSpacing: 0 rivals inside 9.5 m at kickoff
- pass · tapPassReachesTeammate: 20/20 taps reached a teammate
- pass · heldShotReachesGoal: 20/20 held shots from 20 m reached the goal line or the keeper
- pass · heldKickFollowsAim: 20/20 held kicks aimed sideways in midfield went that way instead of at goal
- pass · holdInTheirHalfShoots: 20/20 holds in the rival half shot at goal even when aimed sideways
- pass · holdInOwnHalfClears: 20/20 holds in the own half sent a high clearance upfield
- pass · longHoldLiftsTheBall: 20/20 long holds sent the ball above 2 m
- pass · spaceSwitchesWhenDefending: 20/20 Space presses far from the carrier switched to a closer teammate
- pass · passButtonPasses: 20/20 PASE taps reached a teammate
- pass · passButtonSwitches: 20/20 PASE presses without the ball switched player
- pass · shotButtonTapShoots: 20/20 quick TIRO taps in the rival half shot instead of passing
- pass · idleStickMarksTheCarrier: 20/20 times the player closed on the carrier with the stick released (touch assist)
- pass · holdBeforeTheBallStillKicks: 20/20 holds started before receiving still kicked on release
- pass · mentalityChangesShape: average team depth 33.9 m defending vs 44.3 m attacking
- pass · kickHasAWindup: 20/20 passes left the foot a few frames after the press, not on it
- pass · defenderTouchGivesCorner: 20/20 balls a defender put over his own goal line gave a corner
- pass · sidelineGivesThrowIn: 20/20 balls over the sideline gave a throw-in with the ball over the thrower's head
- pass · crossesGetHeaded: 20/20 crosses to an unmarked striker were headed
- pass · slideTackleRuns: 53/100 TIRO presses 3 m from the carrier slid in and won or knocked the ball loose
- pass · keeperDivesToTheCorner: 20/20 shots to a corner made the keeper dive
- pass · heldPassGoesThrough: 20/20 held passes went into the space ahead of the runner
- pass · playStopsToDecide: 20/20 plays stood still for a second while waiting for the choice
- pass · holdingTheGoalOnlyAims: 20/20 held presses on the goal kept aiming, without shooting
- pass · theBallGoesToTheChosenPoint: 20/20 rounds put five shots, low and high to both posts and one to the middle, on the chosen point
- pass · onlyADrawnStrokeShoots: 20/20 times a short stroke or one drawn backwards did not shoot, and the back button left the aim
- pass · runReachesThePoint: 20/20 runs of 38 m ended on the chosen spot with a rival alongside
- pass · tapStopsTheRun: 20/20 taps during a run stopped it to decide
- pass · oneTapPasses: 20/20 taps passed to the teammate, and a press that slid back to the carrier did nothing
- pass · dragSendsItIntoSpace: 20/20 drags sent the ball to where the finger was lifted and a teammate ran onto it
- pass · shortDragCancels: 20/20 drags brought back to the player did nothing
- pass · keeperIsFlyingWhenTheBallArrives: seconds into the dive: 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39
- pass · aRecoveryIsACounter: 20/20 recoveries went on as a counter while the team had attacked less
- pass · thereIsTimeToChooseTheSide: 20/20 rival shots from 8 to 27 m waited at least 0.8 s, and the right side still saved them
- pass · youPlaceTheHeader: 20/20 crosses stopped to draw the header, and it went in where the stroke ended
- pass · postsAreReal: 20/20 balls on the post came back and said so, and one just inside went in
- pass · keeperTipsItToTheCorner: 20/20 parried shots near the post ended as our corner
- pass · softShotsBend: 20/20 placed shots curled out and came back to the drawn spot
- pass · rivalsPlayTheirWay: {"toque":{"passes":0.6,"far":18.2,"wide":8.1,"shots":51,"beat":0},"lejos":{"passes":0,"far":22.5,"wide":4.8,"shots":60,"beat":0},"encara":{"passes":0.2,"far":18.1,"wide":6.4,"shots":59,"beat":10},"bandas":{"passes":0.5,"far":20.9,"wide":20.7,"shots":58,"beat":0}}
- pass · passGoesIntoSpace: 20/20 passes with room ahead were met on the run, speeds 12.4 12.4 11 11.4 12.4 10.2 12.4 12.4 12.3 12.4 7 9.9 12.4 8.3 12.4 6 7.6 12.4 12 7.9
- pass · touchBeforeChoosing: 20/20 receivers took a touch before the next choice
- pass · thePartyStaysOnTheGrass: 20/20 scorers celebrated on the pitch with the stick still pushed at the goal, 1:85 1:86 1:88 1:90 1:93 1:85 1:86 1:88 1:90 1:93 1:85 1:86 1:88 1:90 1:93 1:85 1:86 1:88 1:90 1:93
- pass · noShotWithoutAnAngle: open true, from the goal line false
- pass · theGoalYouSeeIsTheOneYouTap: inside true, outside false
- pass · nobodyFarBehindIsOffered: 2 offers
- pass · offersAreApart: 20/20 times the three marked mates were in different directions
- pass · passFollowsItsLine: 20/20 received by the chosen mate, degrees off the line: 0.2 0.4 2.9 1.6 2.5 0.4 0 2.9 1.3 2.6 2.2 2.6 1.7 0.3 0.4 0.7 0.2 2.9 2.6 1.2
- pass · runnerBeatsHisMan: 20/20 runners left the defender behind, closest 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5
- pass · goalsAreCelebrated: 18/20 scorers ended with three mates around and nobody in front, 3 3 3 3 2 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3
- pass · aTapEndsTheParty: 20/20 taps went on to the kick-off
- pass · chosenSideDecidesTheSave: 30/30 shots were saved on the right side, and 30/30 went in on the wrong one
- pass · challengesRunToTheEnd: 6/6 challenges set up, ran without input and ended
- pass · cpuGetsHarder: bot goal difference 0.8 against the first CPU vs -5.0 against the last

## By case

| Stadium | Mode | Mentality | Goals | Bot score | Shots | Pass % | Bot possession | Bunching | Tackle win | Depth |
|---|---|---|---|---|---|---|---|---|---|---|
| potrero | bot | 0 | 3.8 | 1-4 1-5 2-2 0-2 1-2 0-3 | 8.7 | 93 | 61 | 2.0 | 18 | 31.7 |
| potrero | ai | 0 | 3.3 | 1-3 1-4 0-1 | 10.0 | 87 | 46 | 2.1 | 20 | 32.5 |
| municipal | bot | 0 | 5.5 | 1-3 1-3 3-5 2-4 1-3 2-5 | 10.3 | 90 | 58 | 2.0 | 19 | 30.2 |
| municipal | ai | 0 | 3.3 | 0-3 2-5 0-0 | 9.0 | 93 | 43 | 2.1 | 19 | 32.7 |
| coloso | bot | 0 | 4.2 | 2-3 1-1 1-2 2-4 1-4 0-4 | 8.5 | 89 | 61 | 2.1 | 15 | 32.6 |
| coloso | ai | 0 | 5.3 | 3-3 0-2 3-5 | 10.3 | 87 | 40 | 2.2 | 19 | 34.7 |
| municipal | bot | -1 | 3.0 | 1-2 1-3 2-2 1-3 0-1 1-1 | 9.5 | 90 | 63 | 2.0 | 14 | 31.3 |
| municipal | bot | 1 | 4.3 | 1-4 1-5 1-1 1-3 2-2 1-4 | 10.0 | 88 | 53 | 2.1 | 14 | 33.5 |
