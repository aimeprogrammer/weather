using AngularAuthApi.Context;
using AngularAuthApi.Models.DTO_s;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

[ApiController]
[Route("api/[controller]")]

public class WeatherController : ControllerBase
{
    private readonly AppDbContext _context;

    public WeatherController(AppDbContext context)
    {
        _context = context;
    }
    [HttpGet("all")]
    public async Task<IActionResult> GetAllWeatherData()
    {
        var weatherData = await _context.WeatherHistory.ToListAsync();
        return Ok(weatherData);
    }


    [HttpGet("city")]
    public async Task<IActionResult> GetWeatherDataByCity( string city)
    {
        if (string.IsNullOrEmpty(city))
        {
            return BadRequest("City is required");
        }

        var weatherData = await _context.WeatherHistory
            .Where(w => w.City == city)
            .OrderByDescending(w => w.Date) // Order by Date in descending order (latest first)
            .Take(7)                    // Limit the number of results
            .ToListAsync();

        return Ok(weatherData);
    }

    [HttpPost("save")]
    public async Task<IActionResult> SaveWeatherData([FromBody] WeatherHistory weather)
    {
        if (weather == null)
        {
            return BadRequest("Weather data is null.");
        }

        _context.WeatherHistory.Add(weather);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Weather data saved successfully" });
    }
}
