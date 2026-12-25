# Revancha gameplay QA

Bot plays as the user, 18 matches at three stadiums, plus AI-only matches and scripted scenarios.

| Metric | Value | Target | Result |
|---|---|---|---|
| goalsPerMatch | 2.9 | 2 to 6 | pass |
| shotsPerMatch | 9.4 | 8 to 24 | pass |
| onTargetRate | 0.57 | 0.35 to 0.7 | pass |
| passCompletion | 0.90 | 0.65 to 0.93 | pass |
| botPossession | 0.64 | 0.35 to 0.65 | pass |
| bunchingNearBall | 1.9 | 0 to 4 | pass |
| stuckBalls | 0.0 | 0 to 0 | pass |
| autoSwitchesPerMinute | 4.6 | 0 to 10 | pass |
| restartsPerMatch | 2.7 | 0 to 14 | pass |
| secondsToFirstShot | 13.5 | 0 to 25 | pass |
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
- pass · mentalityChangesShape: average team depth 29.6 m defending vs 42.8 m attacking
- pass · kickHasAWindup: 20/20 passes left the foot a few frames after the press, not on it
- pass · defenderTouchGivesCorner: 20/20 balls a defender put over his own goal line gave a corner
- pass · sidelineGivesThrowIn: 20/20 balls over the sideline gave a throw-in with the ball over the thrower's head
- pass · crossesGetHeaded: 20/20 crosses to an unmarked striker were headed
- pass · slideTackleRuns: 54/100 TIRO presses 3 m from the carrier slid in and won or knocked the ball loose
- pass · keeperDivesToTheCorner: 20/20 shots to a corner made the keeper dive
- pass · heldPassGoesThrough: 20/20 held passes went into the space ahead of the runner
- pass · playStopsToDecide: 20/20 plays stood still for a second while waiting for the choice
- pass · holdingTheGoalOnlyAims: 20/20 held presses on the goal kept aiming, without shooting
- pass · longerHoldKicksHarder: 20/20 releases shot, and holding half a second and a second made the ball clearly faster each time
- pass · leavingTheGoalCancels: 20/20 presses that left the goal did nothing, and coming back started the power again
- pass · runReachesThePoint: 20/20 runs of 38 m ended on the chosen spot with a rival alongside
- pass · tapStopsTheRun: 20/20 taps during a run stopped it to decide
- pass · oneTapPasses: 20/20 taps passed to the teammate, and a press that slid off him did nothing
- pass · dragRuns: 20/20 drags ran with the ball to where the finger was lifted
- pass · shortDragCancels: 20/20 drags brought back to the player did nothing
- pass · keeperIsFlyingWhenTheBallArrives: seconds into the dive: 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23 0.23
- pass · aRecoveryIsACounter: 20/20 recoveries went on as a counter while the team had attacked less
- pass · postsAreReal: 20/20 balls on the post came back and said so, and one just inside went in
- pass · keeperTipsItToTheCorner: 20/20 parried shots near the post ended as our corner
- pass · softShotsBend: 20/20 placed shots curled out and came back to the drawn spot
- pass · rivalsPlayTheirWay: {"toque":{"passes":1,"far":15.5,"wide":10.9,"shots":45,"beat":0},"lejos":{"passes":0.3,"far":20,"wide":6.7,"shots":55,"beat":0},"encara":{"passes":0.3,"far":13.8,"wide":7.1,"shots":57,"beat":15},"bandas":{"passes":2,"far":21.8,"wide":25.3,"shots":26,"beat":0}}
- pass · passFollowsItsLine: 20/20 received by the chosen mate, degrees off the line: 2.4 2.8 2 1.4 1.4 2.1 2.1 1.1 3.3 0.2 0.3 1.6 1.5 1.3 2 3.1 1.5 0.6 1.9 2.7
- pass · runnerBeatsHisMan: 20/20 runners left the defender behind, closest 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6
- pass · goalsAreCelebrated: 19/20 scorers ended with three mates around and nobody in front, 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3
- pass · aTapEndsTheParty: 20/20 taps went on to the kick-off
- pass · chosenSideDecidesTheSave: 56/60 shots were saved on the right side and went in on the wrong one
- pass · challengesRunToTheEnd: 6/6 challenges set up, ran without input and ended
- pass · cpuGetsHarder: bot goal difference 2.0 against the first CPU vs -3.0 against the last

## By case

| Stadium | Mode | Mentality | Goals | Bot score | Shots | Pass % | Bot possession | Bunching | Tackle win | Depth |
|---|---|---|---|---|---|---|---|---|---|---|
| potrero | bot | 0 | 3.3 | 3-2 1-3 1-3 1-2 1-3 0-0 | 8.5 | 91 | 69 | 1.9 | 18 | 30.9 |
| potrero | ai | 0 | 1.3 | 0-1 0-1 0-2 | 11.0 | 90 | 49 | 1.9 | 28 | 29.4 |
| municipal | bot | 0 | 2.5 | 1-2 0-0 1-1 1-3 1-2 0-3 | 9.7 | 89 | 61 | 1.9 | 19 | 30.5 |
| municipal | ai | 0 | 2.7 | 0-3 1-1 0-3 | 10.7 | 96 | 48 | 1.9 | 19 | 30.9 |
| coloso | bot | 0 | 2.8 | 2-2 1-3 0-1 1-2 2-2 0-1 | 10.0 | 91 | 63 | 2.0 | 19 | 30.5 |
| coloso | ai | 0 | 3.0 | 1-3 0-3 0-2 | 8.7 | 91 | 44 | 2.1 | 20 | 32.4 |
| municipal | bot | -1 | 2.7 | 2-2 1-2 1-1 1-2 0-0 1-3 | 8.7 | 91 | 65 | 1.9 | 24 | 29.0 |
| municipal | bot | 1 | 3.5 | 4-3 1-3 1-2 1-1 0-1 1-3 | 10.0 | 90 | 54 | 2.1 | 25 | 33.4 |
