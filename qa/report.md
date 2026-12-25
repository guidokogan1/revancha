# Revancha gameplay QA

Bot plays as the user, 18 matches at three stadiums, plus AI-only matches and scripted scenarios.

| Metric | Value | Target | Result |
|---|---|---|---|
| goalsPerMatch | 2.8 | 2 to 6 | pass |
| shotsPerMatch | 9.4 | 8 to 24 | pass |
| onTargetRate | 0.59 | 0.35 to 0.7 | pass |
| passCompletion | 0.87 | 0.65 to 0.9 | pass |
| botPossession | 0.62 | 0.35 to 0.65 | pass |
| bunchingNearBall | 1.8 | 0 to 4 | pass |
| stuckBalls | 0.0 | 0 to 0 | pass |
| autoSwitchesPerMinute | 4.8 | 0 to 10 | pass |
| restartsPerMatch | 3.3 | 0 to 14 | pass |
| secondsToFirstShot | 16.3 | 0 to 25 | pass |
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
- pass · mentalityChangesShape: average team depth 30.4 m defending vs 41.4 m attacking
- pass · kickHasAWindup: 20/20 passes left the foot a few frames after the press, not on it
- pass · defenderTouchGivesCorner: 20/20 balls a defender put over his own goal line gave a corner
- pass · sidelineGivesThrowIn: 20/20 balls over the sideline gave a throw-in with the ball over the thrower's head
- pass · crossesGetHeaded: 20/20 crosses to an unmarked striker were headed
- pass · slideTackleRuns: 57/100 TIRO presses 3 m from the carrier slid in and won or knocked the ball loose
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
- pass · keeperIsFlyingWhenTheBallArrives: seconds into the dive: 0.25 0.23 0.23 0.24 0.23 0.23 0.23 -1 0.26 0.23 0.19 0.24 0.24 0.23 0.23 0.22 0.23 0.24 0.23 0.37
- pass · aRecoveryIsACounter: 20/20 recoveries went on as a counter while the team had attacked less
- pass · runnerBeatsHisMan: 20/20 runners left the defender behind, closest 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6
- pass · goalsAreCelebrated: 19/20 scorers ended with three mates around and nobody in front, 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3
- pass · aTapEndsTheParty: 20/20 taps went on to the kick-off
- pass · chosenSideDecidesTheSave: 17/20 shots were saved on the right side and went in on the wrong one
- pass · challengesRunToTheEnd: 6/6 challenges set up, ran without input and ended
- pass · cpuGetsHarder: bot goal difference 2.3 against the first CPU vs -3.2 against the last

## By case

| Stadium | Mode | Mentality | Goals | Bot score | Shots | Pass % | Bot possession | Bunching | Tackle win | Depth |
|---|---|---|---|---|---|---|---|---|---|---|
| potrero | bot | 0 | 2.7 | 0-3 0-3 1-1 1-3 0-2 1-1 | 8.7 | 87 | 64 | 1.8 | 21 | 29.8 |
| potrero | ai | 0 | 2.3 | 1-1 0-1 1-3 | 10.7 | 87 | 50 | 1.9 | 17 | 31.8 |
| municipal | bot | 0 | 3.7 | 1-1 1-3 1-2 1-2 1-4 1-4 | 11.3 | 85 | 58 | 1.8 | 21 | 28.3 |
| municipal | ai | 0 | 2.3 | 0-0 2-2 1-2 | 11.0 | 84 | 54 | 1.8 | 14 | 30.2 |
| coloso | bot | 0 | 2.2 | 0-0 2-5 0-1 1-2 0-1 0-1 | 8.2 | 88 | 63 | 1.8 | 18 | 28.6 |
| coloso | ai | 0 | 1.7 | 0-1 0-2 0-2 | 9.0 | 84 | 42 | 2.0 | 32 | 32.2 |
| municipal | bot | -1 | 2.5 | 1-0 2-3 0-3 1-2 0-1 0-2 | 7.7 | 89 | 67 | 1.9 | 17 | 27.2 |
| municipal | bot | 1 | 2.0 | 1-2 0-2 0-2 0-2 0-1 0-2 | 9.2 | 81 | 51 | 1.9 | 20 | 32.2 |
