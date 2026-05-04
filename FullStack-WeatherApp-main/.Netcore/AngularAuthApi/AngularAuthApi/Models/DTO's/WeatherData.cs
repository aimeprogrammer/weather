using System.ComponentModel.DataAnnotations;

namespace AngularAuthApi.Models.DTO_s
{
    public class WeatherData
    {
        [Key] public int Id { get; set; }
        public string City { get; set; }
        public int RetrievalCount { get; set; }
    }
}
