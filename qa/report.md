# Revancha gameplay QA

Bot plays as the user, 18 matches at three stadiums, plus AI-only matches and scripted scenarios.

| Metric | Value | Target | Result |
|---|---|---|---|
| goalsPerMatch | 2.5 | 2 to 6 | pass |
| shotsPerMatch | 9.7 | 8 to 24 | pass |
| onTargetRate | 0.60 | 0.35 to 0.7 | pass |
| passCompletion | 0.90 | 0.65 to 0.93 | pass |
| botPossession | 0.63 | 0.35 to 0.68 | pass |
| bunchingNearBall | 1.9 | 0 to 4 | pass |
| stuckBalls | 0.0 | 0 to 0 | pass |
| autoSwitchesPerMinute | 4.6 | 0 to 10 | pass |
| restartsPerMatch | 2.9 | 0 to 14 | pass |
| secondsToFirstShot | 13.8 | 0 to 25 | pass |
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
- pass · mentalityChangesShape: average team depth 30.9 m defending vs 39.4 m attacking
- pass · kickHasAWindup: 20/20 passes left the foot a few frames after the press, not on it
- pass · defenderTouchGivesCorner: 20/20 balls a defender put over his own goal line gave a corner
- pass · sidelineGivesThrowIn: 20/20 balls over the sideline gave a throw-in with the ball over the thrower's head
- pass · crossesGetHeaded: 20/20 crosses to an unmarked striker were headed
- pass · slideTackleRuns: 53/100 TIRO presses 3 m from the carrier slid in and won or knocked the ball loose
- pass · keeperDivesToTheCorner: 20/20 shots to a corner made the keeper dive
- pass · heldPassGoesThrough: 20/20 held passes went into the space ahead of the runner
- pass · playStopsToDecide: 20/20 plays stood still for a second while waiting for the choice
- pass · holdingTheGoalOnlyAims: 20/20 held presses on the goal kept aiming, without shooting
- pass · longerHoldKicksHarder: 20/20 releases shot, and holding half a second and a second made the ball clearly faster each time
- pass · leavingTheGoalCancels: 20/20 presses that left the goal did nothing, and coming back started the power again
- pass · runReachesThePoint: 20/20 runs of 38 m ended on the chosen spot with a rival alongside
- pass · tapStopsTheRun: 20/20 taps during a run stopped it to decide
- pass · oneTapPasses: 17/20 taps passed to the teammate, and a press that slid off him did nothing
- pass · dragRuns: 20/20 drags ran with the ball to where the finger was lifted
- pass · shortDragCancels: 20/20 drags brought back to the player did nothing
- pass · keeperIsFlyingWhenTheBallArrives: seconds into the dive: 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23
- pass · aRecoveryIsACounter: 20/20 recoveries went on as a counter while the team had attacked less
- pass · postsAreReal: 20/20 balls on the post came back and said so, and one just inside went in
- pass · keeperTipsItToTheCorner: 20/20 parried shots near the post ended as our corner
- pass · softShotsBend: 20/20 placed shots curled out and came back to the drawn spot
- pass · rivalsPlayTheirWay: {"toque":{"passes":1.3,"far":15.7,"wide":10.7,"shots":41,"beat":0},"lejos":{"passes":0.4,"far":19,"wide":7.2,"shots":56,"beat":0},"encara":{"passes":0.2,"far":14.4,"wide":6.3,"shots":56,"beat":9},"bandas":{"passes":1,"far":16.4,"wide":25.9,"shots":35,"beat":0}}
- pass · passGoesIntoSpace: 20/20 passes with room ahead were met on the run, speeds 9.1 12.2 9.3 12.3 12.3 9.1 8 9.8 8.7 12.1 9.5 9 10.4 8.1 9.4 9.8 12.2 9.1 9.2 8.4
- pass · touchBeforeChoosing: 20/20 receivers took a touch before the next choice
- pass · offersAreApart: 20/20 times the three marked mates were in different directions
- pass · passFollowsItsLine: 20/20 received by the chosen mate, degrees off the line: 2 2.1 3.2 3.8 3.7 2.1 1.8 0.9 1.2 2 0.2 2.6 3 2.3 2.7 1 3.1 1.5 1.1 1.3
- pass · runnerBeatsHisMan: 20/20 runners left the defender behind, closest 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5 2.5
- pass · goalsAreCelebrated: 19/20 scorers ended with three mates around and nobody in front, 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3
- pass · aTapEndsTheParty: 20/20 taps went on to the kick-off
- pass · chosenSideDecidesTheSave: 54/60 shots were saved on the right side and went in on the wrong one
- pass · challengesRunToTheEnd: 6/6 challenges set up, ran without input and ended
- pass · cpuGetsHarder: bot goal difference 1.7 against the first CPU vs -4.0 against the last

## By case

| Stadium | Mode | Mentality | Goals | Bot score | Shots | Pass % | Bot possession | Bunching | Tackle win | Depth |
|---|---|---|---|---|---|---|---|---|---|---|
| potrero | bot | 0 | 2.5 | 1-1 0-2 0-1 0-2 0-5 0-3 | 11.0 | 85 | 61 | 1.9 | 17 | 28.4 |
| potrero | ai | 0 | 3.7 | 0-4 1-3 0-3 | 11.3 | 89 | 46 | 1.9 | 29 | 31.4 |
| municipal | bot | 0 | 2.5 | 1-1 1-4 1-2 0-0 1-0 1-3 | 9.7 | 92 | 65 | 1.9 | 16 | 30.0 |
| municipal | ai | 0 | 2.7 | 0-1 0-2 0-5 | 9.7 | 93 | 47 | 1.9 | 28 | 31.1 |
| coloso | bot | 0 | 2.5 | 2-2 0-0 0-2 0-1 1-3 0-4 | 8.5 | 94 | 61 | 2.0 | 19 | 31.6 |
| coloso | ai | 0 | 1.7 | 0-2 1-1 0-1 | 10.7 | 90 | 46 | 2.0 | 30 | 29.4 |
| municipal | bot | -1 | 3.3 | 2-1 2-3 1-3 0-1 1-5 0-1 | 10.5 | 89 | 64 | 2.0 | 16 | 27.7 |
| municipal | bot | 1 | 3.0 | 1-2 0-2 2-3 1-2 1-2 0-2 | 9.7 | 89 | 57 | 2.1 | 19 | 32.4 |
