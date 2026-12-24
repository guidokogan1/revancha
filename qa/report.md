# Revancha gameplay QA

Bot plays as the user, 18 matches at three stadiums, plus AI-only matches and scripted scenarios.

| Metric | Value | Target | Result |
|---|---|---|---|
| goalsPerMatch | 3.1 | 2 to 6 | pass |
| shotsPerMatch | 9.8 | 8 to 24 | pass |
| onTargetRate | 0.55 | 0.35 to 0.7 | pass |
| passCompletion | 0.86 | 0.65 to 0.9 | pass |
| botPossession | 0.61 | 0.35 to 0.65 | pass |
| bunchingNearBall | 1.8 | 0 to 4 | pass |
| stuckBalls | 0.0 | 0 to 0 | pass |
| autoSwitchesPerMinute | 5.3 | 0 to 10 | pass |
| restartsPerMatch | 3.2 | 0 to 14 | pass |
| secondsToFirstShot | 12.3 | 0 to 25 | pass |
| msPerStep | 0.01 | 0 to 0.6 | pass |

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
- pass · mentalityChangesShape: average team depth 26.9 m defending vs 50.2 m attacking
- pass · kickHasAWindup: 20/20 passes left the foot a few frames after the press, not on it
- pass · defenderTouchGivesCorner: 20/20 balls a defender put over his own goal line gave a corner
- pass · sidelineGivesThrowIn: 20/20 balls over the sideline gave a throw-in with the ball over the thrower's head
- pass · crossesGetHeaded: 20/20 crosses to an unmarked striker were headed
- pass · slideTackleRuns: 53/100 TIRO presses 3 m from the carrier slid in and won or knocked the ball loose
- pass · keeperDivesToTheCorner: 20/20 shots to a corner made the keeper dive
- pass · heldPassGoesThrough: 20/20 held passes went into the space ahead of the runner
- pass · playStopsToDecide: 20/20 plays stood still for a second while waiting for the choice
- pass · holdAndAimShoots: 20/20 holds aimed at goal shot
- pass · dragToTheGoalShoots: 20/20 drags released on the goal shot instead of running
- pass · twoTapsPass: 20/20 first taps chose a teammate and second taps reached him
- pass · dragRuns: 20/20 drags ran with the ball to where the finger was lifted
- pass · shortDragCancels: 20/20 drags brought back to the player did nothing
- pass · tapInDefenceSlides: 20/20 taps while defending sent a player into a slide
- pass · challengesRunToTheEnd: 6/6 challenges set up, ran without input and ended
- pass · cpuGetsHarder: bot goal difference 0.8 against the first CPU vs -3.5 against the last

## By case

| Stadium | Mode | Mentality | Goals | Bot score | Shots | Pass % | Bot possession | Bunching | Tackle win | Depth |
|---|---|---|---|---|---|---|---|---|---|---|
| potrero | bot | 0 | 2.5 | 0-0 2-3 1-2 1-1 0-2 1-2 | 8.5 | 85 | 62 | 1.8 | 23 | 29.7 |
| potrero | ai | 0 | 3.0 | 1-1 2-3 0-2 | 11.7 | 90 | 50 | 1.9 | 27 | 31.5 |
| municipal | bot | 0 | 3.7 | 0-2 1-3 1-2 0-2 2-4 2-3 | 11.0 | 87 | 61 | 1.8 | 20 | 29.6 |
| municipal | ai | 0 | 2.3 | 0-2 0-2 0-3 | 9.7 | 85 | 47 | 2.0 | 30 | 33.0 |
| coloso | bot | 0 | 3.2 | 2-3 1-2 0-0 1-2 0-4 1-3 | 9.8 | 87 | 60 | 1.8 | 20 | 30.3 |
| coloso | ai | 0 | 3.0 | 2-2 0-2 1-2 | 10.0 | 84 | 50 | 1.9 | 29 | 35.3 |
| municipal | bot | -1 | 2.3 | 1-2 1-2 0-1 0-2 0-2 0-3 | 7.8 | 88 | 63 | 1.8 | 25 | 28.0 |
| municipal | bot | 1 | 2.0 | 1-1 0-2 0-3 2-2 0-0 0-1 | 9.5 | 87 | 55 | 1.9 | 22 | 34.6 |
