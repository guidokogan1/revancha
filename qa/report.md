# Revancha gameplay QA

Bot plays as the user, 18 matches at three stadiums, plus AI-only matches and scripted scenarios.

| Metric | Value | Target | Result |
|---|---|---|---|
| goalsPerMatch | 3.1 | 2 to 6 | pass |
| shotsPerMatch | 8.9 | 8 to 24 | pass |
| onTargetRate | 0.55 | 0.35 to 0.7 | pass |
| passCompletion | 0.85 | 0.65 to 0.9 | pass |
| botPossession | 0.59 | 0.35 to 0.65 | pass |
| bunchingNearBall | 1.8 | 0 to 4 | pass |
| stuckBalls | 0.0 | 0 to 0 | pass |
| autoSwitchesPerMinute | 5.3 | 0 to 10 | pass |
| restartsPerMatch | 3.0 | 0 to 14 | pass |
| secondsToFirstShot | 16.4 | 0 to 25 | pass |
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
- pass · mentalityChangesShape: average team depth 28.3 m defending vs 39.5 m attacking
- pass · kickHasAWindup: 20/20 passes left the foot a few frames after the press, not on it
- pass · defenderTouchGivesCorner: 20/20 balls a defender put over his own goal line gave a corner
- pass · sidelineGivesThrowIn: 20/20 balls over the sideline gave a throw-in with the ball over the thrower's head
- pass · crossesGetHeaded: 20/20 crosses to an unmarked striker were headed
- pass · slideTackleRuns: 11/20 TIRO presses 3 m from the carrier slid in and won or knocked the ball loose
- pass · keeperDivesToTheCorner: 20/20 shots to a corner made the keeper dive
- pass · heldPassGoesThrough: 20/20 held passes went into the space ahead of the runner
- pass · swipeTowardsGoalShoots: 20/20 swipes at goal (gestures) shot
- pass · tapOnTeammatePasses: 20/20 taps on a teammate (gestures) reached him
- pass · swipeWithoutBallSlides: 20/20 swipes while defending (gestures) sent a player into a slide
- pass · challengesRunToTheEnd: 6/6 challenges set up, ran without input and ended
- pass · cpuGetsHarder: bot goal difference 1.0 against the first CPU vs -3.5 against the last

## By case

| Stadium | Mode | Mentality | Goals | Bot score | Shots | Pass % | Bot possession | Bunching | Tackle win | Depth |
|---|---|---|---|---|---|---|---|---|---|---|
| potrero | bot | 0 | 3.7 | 0-2 1-3 2-3 0-4 0-5 0-2 | 9.5 | 84 | 58 | 1.8 | 20 | 30.7 |
| potrero | ai | 0 | 1.3 | 0-1 0-1 0-2 | 8.7 | 87 | 46 | 2.0 | 20 | 33.8 |
| municipal | bot | 0 | 3.3 | 0-2 0-1 1-3 1-4 2-3 1-2 | 8.8 | 86 | 59 | 1.8 | 25 | 30.2 |
| municipal | ai | 0 | 0.33 | 0-0 0-0 0-1 | 9.0 | 93 | 52 | 1.8 | 28 | 28.0 |
| coloso | bot | 0 | 2.3 | 1-1 1-2 0-0 2-3 1-2 0-1 | 8.3 | 87 | 59 | 1.8 | 17 | 29.0 |
| coloso | ai | 0 | 2.3 | 1-1 1-1 1-2 | 8.3 | 92 | 53 | 1.9 | 27 | 27.9 |
| municipal | bot | -1 | 2.8 | 0-1 0-2 2-4 1-0 0-2 1-4 | 9.0 | 86 | 62 | 1.8 | 14 | 27.6 |
| municipal | bot | 1 | 1.3 | 0-1 0-2 0-1 0-1 0-0 1-2 | 7.8 | 85 | 54 | 1.9 | 29 | 34.1 |
