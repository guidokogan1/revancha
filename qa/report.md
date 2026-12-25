# Revancha gameplay QA

Bot plays as the user, 18 matches at three stadiums, plus AI-only matches and scripted scenarios.

| Metric | Value | Target | Result |
|---|---|---|---|
| goalsPerMatch | 2.7 | 2 to 6 | pass |
| shotsPerMatch | 9.7 | 8 to 24 | pass |
| onTargetRate | 0.59 | 0.35 to 0.7 | pass |
| passCompletion | 0.89 | 0.65 to 0.93 | pass |
| botPossession | 0.63 | 0.35 to 0.68 | pass |
| bunchingNearBall | 2.0 | 0 to 4 | pass |
| stuckBalls | 0.0 | 0 to 0 | pass |
| autoSwitchesPerMinute | 5.0 | 0 to 10 | pass |
| restartsPerMatch | 2.6 | 0 to 14 | pass |
| secondsToFirstShot | 12.2 | 0 to 25 | pass |
| msPerStep | 0.02 | 0 to 0.6 | pass |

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
- pass · mentalityChangesShape: average team depth 33.2 m defending vs 40.9 m attacking
- pass · kickHasAWindup: 20/20 passes left the foot a few frames after the press, not on it
- pass · defenderTouchGivesCorner: 20/20 balls a defender put over his own goal line gave a corner
- pass · sidelineGivesThrowIn: 20/20 balls over the sideline gave a throw-in with the ball over the thrower's head
- pass · crossesGetHeaded: 20/20 crosses to an unmarked striker were headed
- pass · slideTackleRuns: 48/100 TIRO presses 3 m from the carrier slid in and won or knocked the ball loose
- pass · keeperDivesToTheCorner: 20/20 shots to a corner made the keeper dive
- pass · heldPassGoesThrough: 20/20 held passes went into the space ahead of the runner
- pass · playStopsToDecide: 20/20 plays stood still for a second while waiting for the choice
- pass · holdingTheGoalOnlyAims: 20/20 held presses on the goal kept aiming, without shooting
- pass · theBallGoesToTheChosenPoint: 20/20 rounds put five shots, low and high to both posts and one to the middle, on the chosen point
- pass · leavingTheGoalCancels: 20/20 presses that left the goal, and touches outside it while aiming, went back without shooting
- pass · runReachesThePoint: 20/20 runs of 38 m ended on the chosen spot with a rival alongside
- pass · tapStopsTheRun: 20/20 taps during a run stopped it to decide
- pass · oneTapPasses: 18/20 taps passed to the teammate, and a press that slid off him did nothing
- pass · dragRuns: 20/20 drags ran with the ball to where the finger was lifted
- pass · shortDragCancels: 20/20 drags brought back to the player did nothing
- pass · keeperIsFlyingWhenTheBallArrives: seconds into the dive: 0.21 0.21 0.2 0.21 0.21 0.21 0.2 0.21 0.21 0.21 0.2 0.21 0.21 0.21 0.2 0.21 0.21 0.21 0.2 0.21
- pass · aRecoveryIsACounter: 20/20 recoveries went on as a counter while the team had attacked less
- pass · thereIsTimeToChooseTheSide: 20/20 rival shots from 8 to 27 m waited more than three and a half seconds, and the right side still saved them
- pass · youPlaceTheHeader: 20/20 crosses stopped to choose the header, and it went in where it was put
- pass · postsAreReal: 20/20 balls on the post came back and said so, and one just inside went in
- pass · keeperTipsItToTheCorner: 20/20 parried shots near the post ended as our corner
- pass · softShotsBend: 20/20 placed shots curled out and came back to the drawn spot
- pass · rivalsPlayTheirWay: {"toque":{"passes":1.1,"far":16.2,"wide":10,"shots":47,"beat":0},"lejos":{"passes":0.2,"far":19.6,"wide":6.2,"shots":59,"beat":0},"encara":{"passes":0.1,"far":13.4,"wide":5.8,"shots":59,"beat":13},"bandas":{"passes":0.9,"far":18.4,"wide":25.3,"shots":38,"beat":0}}
- pass · passGoesIntoSpace: 20/20 passes with room ahead were met on the run, speeds 11.4 12.3 9.5 10.7 9.6 12.4 9.4 12.4 12.5 9.5 10.7 12.4 10 12.5 12.4 12.3 9.7 12.5 9.4 10
- pass · touchBeforeChoosing: 20/20 receivers took a touch before the next choice
- pass · offersAreApart: 20/20 times the three marked mates were in different directions
- pass · passFollowsItsLine: 20/20 received by the chosen mate, degrees off the line: 1.3 2.6 0.2 2.2 1.7 1.7 2.5 1.9 0.9 1 1.4 0.5 1.6 3.1 1.5 1.4 1.5 0.4 2.4 2.5
- pass · runnerBeatsHisMan: 20/20 runners left the defender behind, closest 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6
- pass · goalsAreCelebrated: 19/20 scorers ended with three mates around and nobody in front, 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3
- pass · aTapEndsTheParty: 20/20 taps went on to the kick-off
- pass · chosenSideDecidesTheSave: 30/30 shots were saved on the right side, and 29/30 went in on the wrong one
- pass · challengesRunToTheEnd: 6/6 challenges set up, ran without input and ended
- pass · cpuGetsHarder: bot goal difference 1.8 against the first CPU vs -3.7 against the last

## By case

| Stadium | Mode | Mentality | Goals | Bot score | Shots | Pass % | Bot possession | Bunching | Tackle win | Depth |
|---|---|---|---|---|---|---|---|---|---|---|
| potrero | bot | 0 | 1.8 | 3-3 0-1 1-0 0-2 0-0 0-1 | 8.7 | 90 | 67 | 2.0 | 20 | 28.8 |
| potrero | ai | 0 | 2.3 | 0-2 0-2 0-3 | 9.3 | 86 | 47 | 2.1 | 28 | 32.2 |
| municipal | bot | 0 | 3.2 | 1-2 1-2 0-2 2-2 1-1 2-3 | 10.8 | 88 | 60 | 1.9 | 17 | 29.5 |
| municipal | ai | 0 | 2.3 | 0-0 0-5 0-2 | 11.7 | 90 | 46 | 1.9 | 21 | 32.8 |
| coloso | bot | 0 | 3.0 | 0-1 1-1 0-6 0-1 2-3 2-1 | 9.7 | 89 | 61 | 2.0 | 16 | 31.3 |
| coloso | ai | 0 | 0.33 | 0-0 0-0 0-1 | 9.7 | 91 | 48 | 1.9 | 28 | 29.6 |
| municipal | bot | -1 | 3.3 | 1-2 3-4 1-1 1-3 0-2 0-2 | 10.0 | 93 | 61 | 2.0 | 15 | 28.2 |
| municipal | bot | 1 | 4.3 | 0-0 0-3 0-5 3-5 2-3 2-3 | 11.3 | 90 | 54 | 2.0 | 14 | 34.2 |
